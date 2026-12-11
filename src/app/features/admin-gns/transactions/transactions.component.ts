import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { TransactionService, TransactionResponse } from '../../../core/services/transaction.service';

@Component({
  selector: 'app-transactions',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './transactions.component.html',
  styleUrls: ['./transactions.component.scss']
})
export class TransactionsComponent implements OnInit {
  transactions: TransactionResponse[] = [];
  unliquidatedStudentCount = 0;

  volumeValide: number = 0;

  isLoading = false;
  isLoadingStats = false;
  errorMessage = '';

  filterStatut: string = 'ALL';
  selectedTx: TransactionResponse | null = null;

  openTxDetails(tx: TransactionResponse): void {
    this.selectedTx = tx;
  }

  closeTxDetails(): void {
    this.selectedTx = null;
  }

  constructor(
    private transactionService: TransactionService
  ) {}

  ngOnInit(): void {
    this.loadStats();
    this.loadTransactions();
  }

  loadStats() {
    this.isLoadingStats = true;
    this.transactionService.getGlobalStats().subscribe({
      next: (res: any) => {
        this.volumeValide = res?.totalVolume || 0;
        this.isLoadingStats = false;
      },
      error: () => {
        this.volumeValide = 0;
        this.isLoadingStats = false;
      }
    });
  }

  loadTransactions() {
    this.isLoading = true;
    this.errorMessage = '';

    this.transactionService.findAll(0, 500).subscribe({
      next: (res) => {
        const list: TransactionResponse[] = res.content || res || [];
        this.transactions = list;

        const studentIds = new Set<string>();
        list.forEach((t: any) => {
          if ((t.status === 'VALIDE' || t.status === 'VALIDEE') && !t.deductedFromStudentBourse && t.senderTrackingId) {
            studentIds.add(t.senderTrackingId);
          }
        });
        this.unliquidatedStudentCount = studentIds.size;

        this.isLoading = false;
      },
      error: () => {
        this.transactions = [];
        this.unliquidatedStudentCount = 0;
        this.isLoading = false;
        this.errorMessage = 'Erreur de chargement des transactions';
      }
    });
  }

  get filteredTransactions(): TransactionResponse[] {
    if (this.filterStatut === 'ALL') return this.transactions;
    return this.transactions.filter(t => t.status === this.filterStatut);
  }

  setFilterStatut(statut: string) {
    this.filterStatut = statut;
  }

  getShortId(id: string): string {
    if (!id) return '';
    return id.substring(0, 8).toUpperCase();
  }

  formatNumber(value: number): string {
    if (!value && value !== 0) return '0';
    return new Intl.NumberFormat('fr-FR').format(value);
  }
}
