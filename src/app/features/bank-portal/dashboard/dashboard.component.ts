import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { distinctUntilChanged } from 'rxjs/operators';
import { AuthService } from '../../../core/services/auth.service';
import { AcademicYearContextService } from '../../../core/services/academic-year-context.service';
import {
  BankPortalService,
  BanqueInfo,
  BankFinancialSummary,
  BankTransactionItem
} from '../../../core/services/bank-portal.service';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit, OnDestroy {
  banqueInfo: BanqueInfo | null = null;
  financialSummary: BankFinancialSummary | null = null;
  bankTransactions: BankTransactionItem[] = [];
  transactionSearch = '';
  isLoading = true;
  isLoadingTransactions = false;
  chart: any;

  private _profitChartRef!: ElementRef;
  private yearSub?: Subscription;

  @ViewChild('profitChart') set profitChartRef(ref: ElementRef) {
    if (ref) {
      this._profitChartRef = ref;
      if (!this.chart && this.financialSummary?.monthlyProfits) {
        setTimeout(() => this.initChart(), 10);
      }
    }
  }

  constructor(
    private authService: AuthService,
    private bankPortalService: BankPortalService,
    private yearContext: AcademicYearContextService
  ) {}

  ngOnInit(): void {
    this.yearSub = this.yearContext.selectedYear$
      .pipe(distinctUntilChanged((a, b) => a?.trackingId === b?.trackingId))
      .subscribe(() => {
        this.loadData();
      });
  }

  ngOnDestroy(): void {
    this.yearSub?.unsubscribe();
    if (this.chart) {
      this.chart.destroy();
    }
  }

  formatAmount(val: number | undefined | null): string {
    return new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    }).format(val || 0);
  }

  get filteredTransactions(): BankTransactionItem[] {
    if (!this.transactionSearch.trim()) return this.bankTransactions;
    const q = this.transactionSearch.trim().toLowerCase();
    return this.bankTransactions.filter(t =>
      (t.senderName && t.senderName.toLowerCase().includes(q)) ||
      (t.studentMatricule && t.studentMatricule.toLowerCase().includes(q)) ||
      (t.receiverName && t.receiverName.toLowerCase().includes(q)) ||
      (t.trackingId && t.trackingId.toLowerCase().includes(q))
    );
  }

  get totalTxAmount(): number {
    return this.filteredTransactions.reduce((sum, t) => sum + (t.amount || 0), 0);
  }

  get totalTxFees(): number {
    return this.filteredTransactions.reduce((sum, t) => sum + (t.totalCommission || 0), 0);
  }

  get totalTxBankInterest(): number {
    return this.filteredTransactions.reduce((sum, t) => sum + (t.bankCommission || 0), 0);
  }

  get totalTxGnsShare(): number {
    return this.filteredTransactions.reduce((sum, t) => sum + (t.gnsCommission || 0), 0);
  }

  get totalTxDebited(): number {
    return this.filteredTransactions.reduce((sum, t) => sum + (t.amountDebited ?? t.amount ?? 0), 0);
  }

  getShortId(id: string): string {
    return id ? id.substring(0, 8).toUpperCase() : '';
  }

  loadData(): void {
    const operatorId = this.authService.currentUserValue?.trackingId;
    if (!operatorId) {
      this.isLoading = false;
      return;
    }

    const yearId = this.yearContext.selectedYear?.trackingId;
    this.isLoading = true;

    this.bankPortalService.getBanqueInfo(operatorId).subscribe({
      next: (bank) => {
        this.banqueInfo = bank;
        this.loadFinancialSummary(operatorId, yearId);
        this.loadTransactions(operatorId, yearId);
      },
      error: (err) => {
        console.error('Erreur Info Banque:', err);
        this.loadFinancialSummary(operatorId, yearId);
        this.loadTransactions(operatorId, yearId);
      }
    });
  }

  loadFinancialSummary(operatorId: string, yearId?: string): void {
    this.bankPortalService.getFinancialSummary(operatorId, yearId).subscribe({
      next: (data) => {
        this.financialSummary = data;
        this.isLoading = false;
        if (this._profitChartRef) {
          setTimeout(() => this.initChart(), 10);
        }
      },
      error: (err) => {
        console.error('Erreur Résumé Financier:', err);
        this.financialSummary = {
          totalScolariteUniversites: 0,
          totalDepensesAchats: 0,
          totalCommissionsAchats: 0,
          totalNetCommercants: 0,
          totalCommissionsBanque: 0,
          totalSubventionsVersees: 0,
          nombreTransactions: 0,
          nombreEtudiants: 0,
          nombreMarchands: 0,
          monthlyProfits: []
        };
        this.isLoading = false;
      }
    });
  }

  loadTransactions(operatorId: string, yearId?: string): void {
    this.isLoadingTransactions = true;
    this.bankPortalService.getTransactions(operatorId, yearId).subscribe({
      next: (txs) => {
        this.bankTransactions = txs || [];
        this.isLoadingTransactions = false;
      },
      error: (err) => {
        console.error('Erreur chargement transactions banque:', err);
        this.bankTransactions = [];
        this.isLoadingTransactions = false;
      }
    });
  }

  initChart() {
    if (this.chart) {
      this.chart.destroy();
    }

    if (!this._profitChartRef || !this.financialSummary?.monthlyProfits) return;

    const ctx = this._profitChartRef.nativeElement.getContext('2d');
    this.chart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'],
        datasets: [{
          label: 'Intérêts Bancaires (FCFA)',
          data: this.financialSummary.monthlyProfits,
          borderColor: '#3b82f6',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          borderWidth: 2,
          fill: true,
          tension: 0.4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            min: 0,
            suggestedMax: 1000,
            ticks: {
              color: 'rgba(148, 163, 184, 0.8)',
              callback: function(value) {
                return new Intl.NumberFormat('fr-FR').format(value as number);
              }
            },
            grid: {
              color: 'rgba(148, 163, 184, 0.1)'
            }
          },
          x: {
            ticks: {
              color: 'rgba(148, 163, 184, 0.8)'
            },
            grid: {
              display: false
            }
          }
        }
      }
    });
  }
}
