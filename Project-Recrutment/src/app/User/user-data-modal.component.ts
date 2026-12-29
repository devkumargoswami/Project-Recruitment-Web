import { ChangeDetectorRef, Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { UserModel } from './User.model';

type DataTab = 'education' | 'skills' | 'experience' | 'documents' | 'interviews' | 'results';

@Component({
  selector: 'app-user-data-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './user-data-modal.component.html',
  styleUrls: ['./user-data-modal.component.css']
})
export class UserDataModalComponent implements OnChanges {
  @Input() user: UserModel | null = null;
  @Output() closed = new EventEmitter<void>();

  readonly tabs: { id: DataTab; label: string }[] = [
    { id: 'education', label: 'Education' },
    { id: 'skills', label: 'Skills' },
    { id: 'experience', label: 'Experience' },
    { id: 'documents', label: 'Documents' },
    { id: 'interviews', label: 'Interviews' },
    { id: 'results', label: 'Results' }
  ];

  readonly educationLevels = [
    { id: 1, name: '10th' },
    { id: 2, name: '12th' },
    { id: 3, name: 'Diploma' },
    { id: 4, name: 'BCA' },
    { id: 5, name: 'B.Tech' },
    { id: 6, name: 'MCA' },
    { id: 7, name: 'MBA' }
  ];

  readonly months = [
    { id: 1, name: 'Jan' }, { id: 2, name: 'Feb' }, { id: 3, name: 'Mar' },
    { id: 4, name: 'Apr' }, { id: 5, name: 'May' }, { id: 6, name: 'Jun' },
    { id: 7, name: 'Jul' }, { id: 8, name: 'Aug' }, { id: 9, name: 'Sep' },
    { id: 10, name: 'Oct' }, { id: 11, name: 'Nov' }, { id: 12, name: 'Dec' }
  ];

  readonly interviewStatuses = [
    { id: 1, name: 'Pending' },
    { id: 2, name: 'Scheduled' },
    { id: 3, name: 'Completed' },
    { id: 4, name: 'Selected' },
    { id: 5, name: 'Rejected' }
  ];

  activeTab: DataTab = 'education';
  loading = false;
  saving = false;
  editingId: number | null = null;
  showForm = false;
  feedback: { message: string; type: 'success' | 'error' } | null = null;

  educationList: any[] = [];
  skillsList: any[] = [];
  experienceList: any[] = [];
  documentsList: any[] = [];
  interviewsList: any[] = [];
  resultsList: any[] = [];

  eduForm: any = this.emptyEdu();
  skillForm: any = this.emptySkill();
  expForm: any = this.emptyExp();
  docForm: any = this.emptyDoc();
  ivForm: any = this.emptyInterview();
  resForm: any = this.emptyResult();

  constructor(private http: HttpClient, private cdr: ChangeDetectorRef) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['user'] && this.user) {
      this.activeTab = 'education';
      this.cancelForm();
      this.loadTab('education');
    }
  }

  selectTab(tab: DataTab): void {
    this.activeTab = tab;
    this.cancelForm();
    this.loadTab(tab);
  }

  close(): void {
    this.closed.emit();
  }

  get userId(): number {
    return this.user?.id ?? 0;
  }

  getTabCount(tab: DataTab): number | null {
    switch (tab) {
      case 'education': return this.educationList.length;
      case 'skills': return this.skillsList.length;
      case 'experience': return this.experienceList.length;
      case 'documents': return this.documentsList.length;
      case 'interviews': return this.interviewsList.length;
      case 'results': return this.resultsList.length;
      default: return null;
    }
  }

  levelName(id: number): string {
    return this.educationLevels.find(l => l.id === Number(id))?.name || `Level ${id}`;
  }

  monthName(m?: number | null): string {
    return this.months.find(x => x.id === Number(m))?.name || '';
  }

  interviewStatusName(status: number): string {
    return this.interviewStatuses.find(s => s.id === Number(status))?.name || `Status ${status}`;
  }

  // ── Load data per tab ──
  loadTab(tab: DataTab): void {
    if (!this.userId) return;
    this.loading = true;
    this.feedback = null;

    if (tab === 'education') {
      this.http.get<any[]>(`/api/UserEducation/GetByUser/${this.userId}`)
        .pipe(catchError(() => of([])))
        .subscribe(rows => {
          this.educationList = Array.isArray(rows) ? rows : [];
          this.loading = false;
          this.cdr.detectChanges();
        });
    } else if (tab === 'skills') {
      this.http.get<any[]>(`/api/Skill/Select?userId=${this.userId}`)
        .pipe(catchError(() => of([])))
        .subscribe(rows => {
          this.skillsList = Array.isArray(rows) ? rows : [];
          this.loading = false;
          this.cdr.detectChanges();
        });
    } else if (tab === 'experience') {
      this.http.get<any[]>(`/api/Experience/Select/${this.userId}`)
        .pipe(catchError(() => of([])))
        .subscribe(rows => {
          this.experienceList = Array.isArray(rows) ? rows : [];
          this.loading = false;
          this.cdr.detectChanges();
        });
    } else if (tab === 'documents') {
      this.http.get<any[]>(`/api/Document/GetByUser/${this.userId}`)
        .pipe(catchError(() => of([])))
        .subscribe(rows => {
          this.documentsList = Array.isArray(rows) ? rows : [];
          this.loading = false;
          this.cdr.detectChanges();
        });
    } else if (tab === 'interviews') {
      this.http.get<any[]>(`/api/InterviewSchedule/get/${this.userId}`)
        .pipe(catchError(() => of([])))
        .subscribe(rows => {
          this.interviewsList = Array.isArray(rows) ? rows : [];
          this.loading = false;
          this.cdr.detectChanges();
        });
    } else if (tab === 'results') {
      this.http.get<any[]>(`/api/Result/GetByCandidate/${this.userId}`)
        .pipe(catchError(() => of([])))
        .subscribe(rows => {
          this.resultsList = Array.isArray(rows) ? rows : [];
          this.loading = false;
          this.cdr.detectChanges();
        });
    }
  }

  // ── Empty forms ──
  private emptyEdu() {
    return {
      educationLevelId: 5,
      schoolCollege: '',
      boardUniversity: '',
      degree: '',
      startMonth: 6,
      startYear: 2020,
      endMonth: 5,
      endYear: 2024,
      isContinue: false
    };
  }

  private emptySkill() {
    return { name: '' };
  }

  private emptyExp() {
    return {
      companyName: '',
      designation: '',
      startDate: '',
      endDate: '',
      isCurrent: false
    };
  }

  private emptyDoc() {
    return {
      documentName: '',
      documentPath: ''
    };
  }

  private emptyInterview() {
    return {
      interviewTitle: '',
      interviewDateTime: '',
      interviewBy: '',
      status: 2,
      comments: '',
      recordingPath: ''
    };
  }

  private emptyResult() {
    return {
      technical_marks: 0,
      hr_marks: 0
    };
  }

  // ── Open Add / Edit / Cancel ──
  openAdd(): void {
    this.editingId = null;
    this.showForm = true;
    this.feedback = null;
    if (this.activeTab === 'education') this.eduForm = this.emptyEdu();
    else if (this.activeTab === 'skills') this.skillForm = this.emptySkill();
    else if (this.activeTab === 'experience') this.expForm = this.emptyExp();
    else if (this.activeTab === 'documents') this.docForm = this.emptyDoc();
    else if (this.activeTab === 'interviews') this.ivForm = this.emptyInterview();
    else if (this.activeTab === 'results') this.resForm = this.emptyResult();
  }

  openEditEducation(item: any): void {
    this.editingId = Number(item.id ?? item.Id ?? item.educationId ?? 0);
    this.eduForm = {
      educationLevelId: Number(item.educationLevelId ?? 5),
      schoolCollege: item.schoolCollege ?? '',
      boardUniversity: item.boardUniversity ?? '',
      degree: item.degree ?? '',
      startMonth: Number(item.startMonth ?? 6),
      startYear: Number(item.startYear ?? 2020),
      endMonth: item.endMonth ?? null,
      endYear: item.endYear ?? null,
      isContinue: Boolean(item.isContinue)
    };
    this.showForm = true;
  }

  openEditSkill(item: any): void {
    this.editingId = Number(item.id ?? item.Id ?? 0);
    this.skillForm = { name: item.name ?? '' };
    this.showForm = true;
  }

  openEditExperience(item: any): void {
    this.editingId = Number(item.experienceId ?? item.ExperienceId ?? item.id ?? item.Id ?? 0);
    this.expForm = {
      companyName: item.companyName ?? '',
      designation: item.designation ?? '',
      startDate: this.toDateInput(item.startDate),
      endDate: this.toDateInput(item.endDate),
      isCurrent: Boolean(item.isCurrent)
    };
    this.showForm = true;
  }

  openEditDocument(item: any): void {
    this.editingId = Number(item.documentId ?? item.DocumentId ?? item.id ?? 0);
    this.docForm = {
      documentName: item.documentName ?? '',
      documentPath: item.documentPath ?? ''
    };
    this.showForm = true;
  }

  openEditInterview(item: any): void {
    this.editingId = Number(item.id ?? item.Id ?? 0);
    this.ivForm = {
      interviewTitle: item.interviewTitle ?? '',
      interviewDateTime: this.toDateTimeInput(item.interviewDateTime),
      interviewBy: item.interviewBy ?? '',
      status: Number(item.status ?? 2),
      comments: item.comments ?? '',
      recordingPath: item.recordingPath ?? ''
    };
    this.showForm = true;
  }

  openEditResult(item: any): void {
    this.editingId = Number(item.result_id ?? item.Result_id ?? item.id ?? 0);
    this.resForm = {
      technical_marks: Number(item.technical_marks ?? item.Technical_marks ?? 0),
      hr_marks: Number(item.hr_marks ?? item.Hr_marks ?? 0)
    };
    this.showForm = true;
  }

  cancelForm(): void {
    this.showForm = false;
    this.editingId = null;
  }

  // ── Save actions ──
  saveEducation(): void {
    if (!this.eduForm.degree?.trim() || !this.eduForm.schoolCollege?.trim() || !this.eduForm.boardUniversity?.trim()) {
      this.notify('Degree, School/College, and Board/University are required.', 'error');
      return;
    }
    const payload = {
      id: this.editingId ?? 0,
      userId: this.userId,
      educationLevelId: Number(this.eduForm.educationLevelId),
      schoolCollege: this.eduForm.schoolCollege.trim(),
      boardUniversity: this.eduForm.boardUniversity.trim(),
      degree: this.eduForm.degree.trim(),
      startMonth: Number(this.eduForm.startMonth),
      startYear: Number(this.eduForm.startYear),
      endMonth: this.eduForm.isContinue ? null : (this.eduForm.endMonth ? Number(this.eduForm.endMonth) : null),
      endYear: this.eduForm.isContinue ? null : (this.eduForm.endYear ? Number(this.eduForm.endYear) : null),
      isContinue: Boolean(this.eduForm.isContinue)
    };
    const req$ = this.editingId
      ? this.http.put('/api/UserEducation/Update', payload, { responseType: 'text' })
      : this.http.post('/api/UserEducation/Insert', payload, { responseType: 'text' });
    this.runSave(req$, this.editingId ? 'Education updated!' : 'Education added!', 'education');
  }

  saveSkill(): void {
    if (!this.skillForm.name?.trim()) {
      this.notify('Skill name is required.', 'error');
      return;
    }
    const payload = {
      id: this.editingId ?? 0,
      userId: this.userId,
      name: this.skillForm.name.trim()
    };
    const req$ = this.editingId
      ? this.http.put('/api/Skill/Update', payload, { responseType: 'text' })
      : this.http.post('/api/Skill/Insert', payload, { responseType: 'text' });
    this.runSave(req$, this.editingId ? 'Skill updated!' : 'Skill added!', 'skills');
  }

  saveExperience(): void {
    if (!this.expForm.companyName?.trim() || !this.expForm.designation?.trim() || !this.expForm.startDate) {
      this.notify('Company, Designation, and Start Date are required.', 'error');
      return;
    }
    const payload = {
      id: this.editingId ?? 0,
      userId: this.userId,
      companyName: this.expForm.companyName.trim(),
      designation: this.expForm.designation.trim(),
      startDate: this.expForm.startDate,
      endDate: this.expForm.isCurrent ? null : (this.expForm.endDate || null),
      isCurrent: Boolean(this.expForm.isCurrent)
    };
    const req$ = this.editingId
      ? this.http.put('/api/Experience/Update', payload, { responseType: 'text' })
      : this.http.post('/api/Experience/Insert', payload, { responseType: 'text' });
    this.runSave(req$, this.editingId ? 'Experience updated!' : 'Experience added!', 'experience');
  }

  saveDocument(): void {
    if (!this.docForm.documentName?.trim() || !this.docForm.documentPath?.trim()) {
      this.notify('Document Name and Path/URL are required.', 'error');
      return;
    }
    const payload = {
      documentId: this.editingId ?? 0,
      userId: this.userId,
      documentName: this.docForm.documentName.trim(),
      documentPath: this.docForm.documentPath.trim(),
      createDatetime: new Date().toISOString()
    };
    const req$ = this.editingId
      ? this.http.put('/api/Document/Update', payload, { responseType: 'text' })
      : this.http.post('/api/Document/Insert', payload, { responseType: 'text' });
    this.runSave(req$, this.editingId ? 'Document updated!' : 'Document added!', 'documents');
  }

  saveInterview(): void {
    if (!this.ivForm.interviewTitle?.trim() || !this.ivForm.interviewDateTime || !this.ivForm.interviewBy?.trim()) {
      this.notify('Title, Date/Time, and Interviewer are required.', 'error');
      return;
    }
    const payload = {
      id: this.editingId ?? 0,
      userId: this.userId,
      interviewTitle: this.ivForm.interviewTitle.trim(),
      interviewDateTime: this.ivForm.interviewDateTime,
      interviewBy: this.ivForm.interviewBy.trim(),
      status: Number(this.ivForm.status),
      comments: this.ivForm.comments?.trim() || null,
      recordingPath: this.ivForm.recordingPath?.trim() || null
    };
    const req$ = this.editingId
      ? this.http.put('/api/InterviewSchedule/update', payload, { responseType: 'text' })
      : this.http.post('/api/InterviewSchedule/insert', payload, { responseType: 'text' });
    this.runSave(req$, this.editingId ? 'Interview updated!' : 'Interview scheduled!', 'interviews');
  }

  saveResult(): void {
    const payload = {
      result_id: this.editingId ?? 0,
      candidate_id: this.userId,
      technical_marks: Number(this.resForm.technical_marks ?? 0),
      hr_marks: Number(this.resForm.hr_marks ?? 0)
    };
    const req$ = this.editingId
      ? this.http.put('/api/Result/Update', payload, { responseType: 'text' })
      : this.http.post('/api/Result/Insert', payload, { responseType: 'text' });
    this.runSave(req$, this.editingId ? 'Result updated!' : 'Result added!', 'results');
  }

  // ── Delete actions ──
  deleteItem(tab: DataTab, id: number): void {
    if (!id || !confirm('Delete this record?')) return;
    const urlMap: Record<DataTab, string> = {
      education: `/api/UserEducation/Delete/${id}`,
      skills: `/api/Skill/Delete/${id}`,
      experience: `/api/Experience/Delete/${id}`,
      documents: `/api/Document/Delete/${id}`,
      interviews: `/api/InterviewSchedule/delete/${id}`,
      results: `/api/Result/Delete/${id}`
    };
    this.http.delete(urlMap[tab], { responseType: 'text' }).subscribe({
      next: () => {
        this.notify('Record deleted!', 'success');
        this.loadTab(tab);
      },
      error: (err) => {
        this.notify(this.extractError(err, 'Delete failed'), 'error');
        this.cdr.detectChanges();
      }
    });
  }

  // ── Helpers ──
  private runSave(req$: any, okMsg: string, tab: DataTab): void {
    this.saving = true;
    this.cdr.detectChanges();
    req$.subscribe({
      next: () => {
        this.saving = false;
        this.cancelForm();
        this.notify(okMsg, 'success');
        this.loadTab(tab);
      },
      error: (err: any) => {
        this.saving = false;
        this.notify(this.extractError(err, 'Save failed'), 'error');
        this.cdr.detectChanges();
      }
    });
  }

  private notify(message: string, type: 'success' | 'error'): void {
    this.feedback = { message, type };
    this.cdr.detectChanges();
    setTimeout(() => {
      if (this.feedback?.message === message) {
        this.feedback = null;
        this.cdr.detectChanges();
      }
    }, 3500);
  }

  private extractError(err: any, fallback: string): string {
    if (typeof err?.error === 'string' && err.error.trim()) return err.error;
    return err?.error?.message || err?.message || fallback;
  }

  private toDateInput(val?: string | null): string {
    if (!val) return '';
    return String(val).split('T')[0];
  }

  private toDateTimeInput(val?: string | null): string {
    if (!val) return '';
    return String(val).slice(0, 16);
  }

  getEduId(item: any): number { return Number(item.id ?? item.Id ?? item.educationId ?? 0); }
  getExpId(item: any): number { return Number(item.experienceId ?? item.ExperienceId ?? item.id ?? item.Id ?? 0); }
  getDocId(item: any): number { return Number(item.documentId ?? item.DocumentId ?? item.id ?? 0); }
  getResId(item: any): number { return Number(item.result_id ?? item.Result_id ?? item.id ?? 0); }
}
