import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { AuthService } from '../../../core/services/auth.service';
import { BankPortalService, BankTransactionItem } from '../../../core/services/bank-portal.service';

export interface StudentLiquidationItem {
  trackingId: string;
  studentTrackingId: string;
  studentName: string;
  studentNumber: string;
  accountNumber: string;
  amountDeducted: number;
  trancheAmount?: number;
  reliquatAmount?: number;
  createdAt: string;
  validatedAt: string | null;
  status: 'EN_ATTENTE' | 'PAYE' | string;
}

export interface StudentUnliquidatedSummary {
  studentTrackingId: string;
  studentName: string;
  studentMatricule: string;
  totalAmount: number;
  totalCommission: number;
  totalDebited: number;
  transactionCount: number;
}

@Component({
  selector: 'app-student-liquidations-bank',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './student-liquidations-bank.component.html',
  styleUrls: ['./student-liquidations-bank.component.scss']
})
export class StudentLiquidationsBankComponent implements OnInit {
  liquidations: StudentLiquidationItem[] = [];
  isLoading = false;
  searchQuery = '';
  activeTab: 'ALL' | 'EN_ATTENTE' | 'PAYE' = 'ALL';

  // Dépenses étudiants non prélevées de la banque
  unliquidatedStudents: StudentUnliquidatedSummary[] = [];
  bankTransactions: BankTransactionItem[] = [];
  isLoadingUnliquidated = false;
  searchStudentQuery = '';
  selectedStudentForLiquidation: StudentUnliquidatedSummary | null = null;
  selectedStudentTransactions: BankTransactionItem[] = [];
  isCreatingLiquidation = false;
  creationSuccessMessage = '';

  // Details Modal
  selectedLiquidation: StudentLiquidationItem | null = null;
  bundledTransactions: any[] = [];
  isLoadingDetails = false;

  // Validation state
  referenceVirement = '';
  isValidating = false;
  validationSuccess = false;

  constructor(
    private http: HttpClient,
    private confirmService: ConfirmDialogService,
    private authService: AuthService,
    private bankPortalService: BankPortalService,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['search']) {
        this.searchQuery = params['search'];
      }
    });
    this.refreshAll();
  }

  refreshAll(): void {
    this.loadLiquidations();
    this.loadUnliquidatedExpenses();
  }

  loadLiquidations(): void {
    this.isLoading = true;
    const operatorId = this.authService.getCurrentUserId();
    const url = operatorId
      ? `${environment.apiUrl}/student-liquidations/all?bankOperatorTrackingId=${encodeURIComponent(operatorId)}`
      : `${environment.apiUrl}/student-liquidations/all`;
    this.http.get<StudentLiquidationItem[]>(url).subscribe({
      next: (data) => {
        this.liquidations = data || [];
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Erreur chargement liquidations étudiants:', err);
        this.liquidations = [];
        this.isLoading = false;
      }
    });
  }

  loadUnliquidatedExpenses(): void {
    const operatorId = this.authService.getCurrentUserId();
    if (!operatorId) {
      this.unliquidatedStudents = [];
      this.bankTransactions = [];
      return;
    }

    this.isLoadingUnliquidated = true;
    this.bankPortalService.getTransactions(operatorId).subscribe({
      next: (txs) => {
        const list = txs || [];
        this.bankTransactions = list;
        const grouped = new Map<string, StudentUnliquidatedSummary>();

        list.forEach((t) => {
          const isValid = t.status === 'VALIDE' || t.status === 'VALIDEE';
          if (isValid && !t.deductedFromStudentBourse && t.senderTrackingId) {
            const existing = grouped.get(t.senderTrackingId) || {
              studentTrackingId: t.senderTrackingId,
              studentName: t.senderName || 'Étudiant',
              studentMatricule: t.studentMatricule || '',
              totalAmount: 0,
              totalCommission: 0,
              totalDebited: 0,
              transactionCount: 0
            };
            existing.totalAmount += Number(t.amount || 0);
            existing.totalCommission += Number(t.totalCommission || 0);
            existing.totalDebited += Number(t.amountDebited || t.amount || 0);
            existing.transactionCount += 1;
            grouped.set(t.senderTrackingId, existing);
          }
        });

        this.unliquidatedStudents = Array.from(grouped.values());
        this.isLoadingUnliquidated = false;
      },
      error: (err) => {
        console.error('Erreur chargement dépenses non prélevées:', err);
        this.unliquidatedStudents = [];
        this.bankTransactions = [];
        this.isLoadingUnliquidated = false;
      }
    });
  }

  get filteredUnliquidatedStudents(): StudentUnliquidatedSummary[] {
    if (!this.searchStudentQuery || !this.searchStudentQuery.trim()) {
      return this.unliquidatedStudents;
    }
    const q = this.searchStudentQuery.trim().toLowerCase();
    return this.unliquidatedStudents.filter(s =>
      (s.studentName && s.studentName.toLowerCase().includes(q)) ||
      (s.studentMatricule && s.studentMatricule.toLowerCase().includes(q))
    );
  }

  openCreateLiquidationModal(student: StudentUnliquidatedSummary): void {
    this.selectedStudentForLiquidation = student;
    this.creationSuccessMessage = '';
    this.selectedStudentTransactions = this.bankTransactions.filter(t =>
      t.senderTrackingId === student.studentTrackingId &&
      (t.status === 'VALIDE' || t.status === 'VALIDEE') &&
      !t.deductedFromStudentBourse
    );
  }

  closeCreateLiquidationModal(): void {
    this.selectedStudentForLiquidation = null;
    this.selectedStudentTransactions = [];
    this.creationSuccessMessage = '';
  }

  createStudentLiquidation(): void {
    if (!this.selectedStudentForLiquidation || this.isCreatingLiquidation) return;

    this.isCreatingLiquidation = true;
    const body = {
      studentTrackingId: this.selectedStudentForLiquidation.studentTrackingId
    };

    this.http.post<StudentLiquidationItem>(`${environment.apiUrl}/student-liquidations`, body).subscribe({
      next: () => {
        this.isCreatingLiquidation = false;
        this.creationSuccessMessage = 'Ordre de prélèvement généré avec succès (statut EN_ATTENTE).';
        this.refreshAll();
        setTimeout(() => this.closeCreateLiquidationModal(), 1400);
      },
      error: (err) => {
        this.isCreatingLiquidation = false;
        this.confirmService.alert(err?.error?.message || 'Erreur lors de la génération du prélèvement étudiant.', 'Erreur', 'danger');
      }
    });
  }

  setTab(tab: 'ALL' | 'EN_ATTENTE' | 'PAYE'): void {
    this.activeTab = tab;
  }

  get filteredLiquidations(): StudentLiquidationItem[] {
    return this.liquidations.filter(item => {
      const matchTab = this.activeTab === 'ALL' || item.status === this.activeTab;
      if (!this.searchQuery) return matchTab;
      const q = this.searchQuery.toLowerCase();
      const matchSearch = (
        (item.studentName && item.studentName.toLowerCase().includes(q)) ||
        (item.studentNumber && item.studentNumber.toLowerCase().includes(q)) ||
        (item.trackingId && item.trackingId.toLowerCase().includes(q)) ||
        (item.accountNumber && item.accountNumber.toLowerCase().includes(q))
      );
      return matchTab && matchSearch;
    });
  }

  get totalAmount(): number {
    return this.liquidations.reduce((sum, item) => sum + (item.amountDeducted || 0), 0);
  }

  get pendingAmount(): number {
    return this.liquidations
      .filter(item => item.status === 'EN_ATTENTE')
      .reduce((sum, item) => sum + (item.amountDeducted || 0), 0);
  }

  get pendingCount(): number {
    return this.liquidations.filter(item => item.status === 'EN_ATTENTE').length;
  }

  get paidCount(): number {
    return this.liquidations.filter(item => item.status === 'PAYE').length;
  }

  openDetails(item: StudentLiquidationItem): void {
    this.selectedLiquidation = item;
    this.isLoadingDetails = true;
    this.referenceVirement = '';
    this.validationSuccess = false;
    this.bundledTransactions = [];

    this.http.get<any[]>(`${environment.apiUrl}/transactions/student-liquidation/${item.trackingId}`).subscribe({
      next: (txs) => {
        this.bundledTransactions = txs || [];
        this.isLoadingDetails = false;
      },
      error: (err) => {
        console.error('Erreur transactions regroupées:', err);
        this.isLoadingDetails = false;
      }
    });
  }

  closeDetails(): void {
    this.selectedLiquidation = null;
    this.bundledTransactions = [];
    this.referenceVirement = '';
    this.validationSuccess = false;
  }

  validerVirement(): void {
    if (!this.selectedLiquidation) return;
    if (!this.referenceVirement || !this.referenceVirement.trim()) {
      this.confirmService.alert('Veuillez saisir le numéro de référence du virement bancaire.', 'Référence requise', 'warning');
      return;
    }

    this.isValidating = true;
    const trackingId = this.selectedLiquidation.trackingId;
    const url = `${environment.apiUrl}/student-liquidations/${trackingId}/valider?referenceVirement=${encodeURIComponent(this.referenceVirement.trim())}`;

    this.http.patch<StudentLiquidationItem>(url, {}).subscribe({
      next: (res) => {
        this.isValidating = false;
        this.validationSuccess = true;
        this.loadLiquidations();
        setTimeout(() => this.closeDetails(), 1600);
      },
      error: (err) => {
        console.error(err);
        this.isValidating = false;
        this.confirmService.alert(err?.error?.message || 'Erreur lors de la validation du virement étudiant.', 'Erreur', 'danger');
      }
    });
  }

  getShortId(id: string): string {
    return id ? id.substring(0, 8).toUpperCase() : '';
  }

  formatNumber(val: number): string {
    if (!val && val !== 0) return '0';
    return new Intl.NumberFormat('fr-FR').format(val);
  }
}
