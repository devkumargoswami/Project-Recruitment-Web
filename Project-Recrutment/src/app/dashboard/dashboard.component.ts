import {
  Component, OnInit, Inject, PLATFORM_ID, OnDestroy,
  ChangeDetectionStrategy, ChangeDetectorRef, ViewChild
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Subject, takeUntil, forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService, AuthUser } from '../service/auth.service';
import { DashboardService } from '../service/dashboard.service';
import { Result } from '../result/result.model';

import { InterviewScheduleService } from '../interview Schedule/interview-schedule.service';
import { InterviewSchedule, InterviewStatus } from '../interview Schedule/interview-schedule.model';
import { UserListComponent } from '../User/User-list.component';

interface NavItem {
  id?: string; icon?: string; label?: string;
  divider?: boolean; dlabel?: string; admin?: boolean;
}
interface RoleConfig {
  color: string; grad: string; badge: string;
  stats: string[]; nav: NavItem[]; actions: Record<string, string>;
}
interface Education  { educationId: number; userId: number; educationLevelId: number; schoolCollege: string; boardUniversity?: string; degree: string; startMonth: number; startYear: number; endMonth: number; endYear: number; isContinue: boolean; }
interface Skill      { id: number; name: string; level: string; }
interface Experience { id: number; company: string; position: string; duration: string; description?: string; }
interface Document   { documentId: number; userId: number; documentName: string; documentPath?: string; type?: string; uploadedAt?: string; url?: string; }

type SubDataTab = 'education' | 'skills' | 'experience' | 'documents';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, UserListComponent],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css'],
  changeDetection: ChangeDetectionStrategy.Default
})
export class DashboardComponent implements OnInit, OnDestroy {

  readonly ROLE_CONFIG: Record<string, RoleConfig> = {
    Admin: {
      color: '#60a5fa', grad: 'linear-gradient(135deg,#3b82f6,#6366f1)', badge: 'badge-blue',
      stats: ['Users', 'Interviews', 'Results', 'Experience'],
      nav: [
        { id: 'overview',   icon: '&#x1F4CA;', label: 'Dashboard' },
        { id: 'users',      icon: '&#x1F465;', label: 'All Users', admin: true },
        { divider: true, dlabel: 'Management' },
        { id: 'experience', icon: '&#x1F4BC;', label: 'Experience' },
        { id: 'interview',  icon: '&#x1F4C5;', label: 'Interviews' },
        { id: 'results',    icon: '&#x1F4CB;', label: 'Results' }
      ],
      actions: {
        overview: 'All Users →',
        users: '+ Add User'
      }
    },
    HR: {
      color: '#fcd34d', grad: 'linear-gradient(135deg,#f59e0b,#d97706)', badge: 'badge-amber',
      stats: ['Education', 'Skills', 'Experience', 'Documents', 'Results'],
      nav: [
        { id: 'profile',    icon: '&#x1F464;', label: 'Profile' },
        { id: 'education',  icon: '&#x1F393;', label: 'Education' },
        { id: 'skills',     icon: '&#x2699;',  label: 'Skills' },
        { id: 'experience', icon: '&#x1F4BC;', label: 'Experience' },
        { id: 'documents',  icon: '&#x1F4C4;', label: 'Documents' },
        { id: 'interview',  icon: '&#x1F4C5;', label: 'Interview Schedule' },
        { id: 'results',    icon: '&#x1F4CB;', label: 'Results' },
        { divider: true, dlabel: 'Management' },
        { id: 'users', icon: '&#x1F465;', label: 'All Users', admin: true }
      ],
      actions: {
        profile: 'Edit Profile', education: '+ Add Education', skills: '+ Add Skill',
        experience: '+ Add Experience', documents: '+ Upload Document',
        interview: '+ Schedule Interview', results: '+ Add Result', users: '+ Add User'
      }
    },
    Employer: {
      color: '#a78bfa', grad: 'linear-gradient(135deg,#8b5cf6,#6d28d9)', badge: 'badge-violet',
      stats: ['Skills', 'Experience', 'Documents', 'Results'],
      nav: [
        { id: 'profile',    icon: '&#x1F464;', label: 'Profile' },
        { id: 'education',  icon: '&#x1F393;', label: 'Education' },
        { id: 'skills',     icon: '&#x2699;',  label: 'Skills' },
        { id: 'experience', icon: '&#x1F4BC;', label: 'Experience' },
        { id: 'documents',  icon: '&#x1F4C4;', label: 'Documents' },
        { id: 'interview',  icon: '&#x1F4C5;', label: 'Interview Schedule' },
        { id: 'results',    icon: '&#x1F4CB;', label: 'Results' }
      ],
      actions: {
        profile: 'Edit Profile', education: '+ Add Education', skills: '+ Add Skill',
        experience: '+ Add Experience', documents: '+ Upload Document',
        interview: '+ Schedule Interview', results: '+ Add Result'
      }
    },
    Candidate: {
      color: '#a2e1c8', grad: 'linear-gradient(135deg,#10b981,#059669)', badge: 'badge-green',
      stats: ['Education', 'Skills', 'Experience', 'Documents', 'Results'],
      nav: [
        { id: 'profile',    icon: '&#x1F464;', label: 'Profile' },
        { id: 'education',  icon: '&#x1F393;', label: 'Education' },
        { id: 'skills',     icon: '&#x2699;',  label: 'Skills' },
        { id: 'experience', icon: '&#x1F4BC;', label: 'Experience' },
        { id: 'documents',  icon: '&#x1F4C4;', label: 'Documents' },
        { id: 'interview',  icon: '&#x1F4C5;', label: 'Interview Schedule' },
        { id: 'results',    icon: '&#x1F4CB;', label: 'Results' }
      ],
      actions: {
        profile: 'Edit Profile', education: '+ Add Education',
        skills: '+ Add Skill', experience: '+ Add Experience',
        documents: '+ Upload Document', interview: '+ Schedule Interview',
        results: '+ Add Result'
      }
    }
  };

  private readonly ROUTED_SECTIONS: Record<string, string> = {
    skills:     '/skills',
    experience: '/experience/list',
    results:    '/results',
    interview:  '/interview-schedule/list'
  };

  readonly SECTION_TITLE: Record<string, string> = {
    overview: 'Admin Dashboard',
    profile: 'Profile', 
    education: 'Education', 
    skills: 'Skills',
    experience: 'Work Experience', 
    documents: 'Documents',
    interview: 'Interview Schedule', 
    results: 'Results', 
    users: 'All Users'
  };

  readonly SKILL_LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];
  readonly subTabs: SubDataTab[] = ['education', 'skills', 'experience', 'documents'];

  // Interview status helpers exposed to template
  readonly InterviewStatus = InterviewStatus;
  readonly InterviewStatusLabels: Record<number, string> = {
    [InterviewStatus.Scheduled]: 'Scheduled',
    [InterviewStatus.Completed]: 'Completed',
    [InterviewStatus.Cancelled]: 'Cancelled',
  };
  readonly InterviewStatusClasses: Record<number, string> = {
    [InterviewStatus.Scheduled]: 'badge-blue',
    [InterviewStatus.Completed]: 'badge-green',
    [InterviewStatus.Cancelled]: 'badge-red',
  };

  // ── Current user ──────────────────────────────────────────────────
  user: AuthUser | null = null;
  currentRole = '';

  // ── Own profile data ──────────────────────────────────────────────
  educationList: Education[]         = [];
  skillsList: Skill[]                = [];
  experienceList: Experience[]       = [];
  documentList: Document[]           = [];
  resultList: Result[]               = [];
  interviewList: InterviewSchedule[] = [];

  // Interview stats
  get interviewTotal()     { return this.interviewList.length; }
  get interviewScheduled() { return this.interviewList.filter(i => i.status === InterviewStatus.Scheduled).length; }
  get interviewCompleted() { return this.interviewList.filter(i => i.status === InterviewStatus.Completed).length; }
  get interviewCancelled() { return this.interviewList.filter(i => i.status === InterviewStatus.Cancelled).length; }

  // ── HR/Admin: all users & overview analytics ──────────────────────
  allUsers: AuthUser[]      = [];
  filteredUsers: AuthUser[] = [];
  adminInterviews: any[]    = [];
  adminResults: any[]       = [];
  adminExperienceCount      = 0;

  // ── HR/Admin: per-user data cache ─────────────────────────────────
  userDataCache = new Map<number, {
    education: Education[];
    skills: Skill[];
    experience: Experience[];
    documents: Document[];
    results: Result[];
  }>();

  // ── Sub-panel state ───────────────────────────────────────────────
  selectedUserForData: AuthUser | null = null;
  subDataTab: SubDataTab | 'results' = 'education';
  subEducation:  Education[]  = [];
  subSkills:     Skill[]      = [];
  subExperience: Experience[] = [];
  subDocuments:  Document[]   = [];
  subResults:    Result[]     = [];

  // ── UI state ──────────────────────────────────────────────────────
  loading          = false;
  deletingId: number | null = null;
  currentSection   = 'profile';
  sidebarOpen      = false;
  userSearchTerm   = '';
  userRoleFilter   = '';
  userStatusFilter = '';

  private destroy$ = new Subject<void>();
  @ViewChild(UserListComponent) userListComp?: UserListComponent;

  constructor(
    private auth: AuthService,
    private dashboardService: DashboardService,
    private interviewService: InterviewScheduleService,
    private http: HttpClient,
    private router: Router,
    private cdr: ChangeDetectorRef,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  ngOnInit(): void {
    const sessionUser = this.auth.getUser();
    if (!sessionUser) { this.router.navigate(['/login']); return; }
    this.user = sessionUser;
    this.currentRole = this.normalizeRoleName(sessionUser.role) ?? 'Candidate';
    if (this.isAdminOrHR()) {
      this.currentSection = 'users';
    }
    this.loadDashboard();
  }

  ngOnDestroy(): void { this.destroy$.next(); this.destroy$.complete(); }

  // ── Utility ───────────────────────────────────────────────────────
  toTitleCase(value: string): string {
    if (!value) return '';
    return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
  }

  formatInterviewDate(dtStr: string): string {
    if (!dtStr) return '—';
    return new Date(dtStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  formatInterviewTime(dtStr: string): string {
    if (!dtStr) return '';
    return new Date(dtStr).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  }

  interviewInitials(title: string): string {
    return title?.trim()?.[0]?.toUpperCase() || 'I';
  }

  getInterviewStatusLabel(status: number | string): string {
    return this.InterviewStatusLabels[Number(status)] || 'Unknown';
  }

  getInterviewStatusClass(status: number | string): string {
    return this.InterviewStatusClasses[Number(status)] || 'badge-blue';
  }

  // ── Getters ───────────────────────────────────────────────────────
  get roleConfig(): RoleConfig {
    return this.ROLE_CONFIG[this.currentRole] || this.ROLE_CONFIG['Candidate'];
  }
  get filteredNavItems(): NavItem[] {
    return this.roleConfig.nav.filter(i => !i.admin || this.isAdminOrHR());
  }
  get currentSectionTitle(): string {
    return this.SECTION_TITLE[this.currentSection] || 'Dashboard';
  }
  get currentActionText(): string {
    return this.roleConfig.actions[this.currentSection] || '';
  }

  isAdminOrHR(): boolean { return ['Admin', 'HR'].includes(this.currentRole); }

  // ── Admin Overview Metrics ────────────────────────────────────────
  get adminTotalUsers(): number { return this.allUsers.length; }
  get adminCount(): number { return this.allUsers.filter(u => u.role === 'Admin' || u.roleId === 1).length; }
  get candidateCount(): number { return this.allUsers.filter(u => u.role === 'Candidate' || u.roleId === 2).length; }
  get adminRolePct(): number { return this.adminTotalUsers ? Math.round((this.adminCount / this.adminTotalUsers) * 100) : 0; }
  get candidateRolePct(): number { return this.adminTotalUsers ? Math.round((this.candidateCount / this.adminTotalUsers) * 100) : 0; }

  get adminTotalInterviews(): number { return this.adminInterviews.length; }
  get adminScheduledInterviews(): number { return this.adminInterviews.filter(i => Number(i.status) === 1 || Number(i.status) === 2).length; }
  get adminCompletedInterviews(): number { return this.adminInterviews.filter(i => Number(i.status) === 3 || Number(i.status) === 4).length; }

  get adminTotalResults(): number { return this.adminResults.length; }
  get adminPassedResults(): number {
    return this.adminResults.filter(r => String(r.status ?? '').toLowerCase().includes('pass') || Number(r.total ?? (Number(r.technical_marks ?? 0) + Number(r.hr_marks ?? 0))) >= 40).length;
  }
  get adminFailedResults(): number { return Math.max(0, this.adminTotalResults - this.adminPassedResults); }
  get adminPassRatePct(): number { return this.adminTotalResults ? Math.round((this.adminPassedResults / this.adminTotalResults) * 100) : 0; }
  get adminAvgTech(): number {
    if (!this.adminTotalResults) return 0;
    const sum = this.adminResults.reduce((acc, r) => acc + Number(r.technical_marks ?? 0), 0);
    return Math.round(sum / this.adminTotalResults);
  }
  get adminAvgHr(): number {
    if (!this.adminTotalResults) return 0;
    const sum = this.adminResults.reduce((acc, r) => acc + Number(r.hr_marks ?? 0), 0);
    return Math.round(sum / this.adminTotalResults);
  }
  get adminAvgTotal(): number {
    if (!this.adminTotalResults) return 0;
    const sum = this.adminResults.reduce((acc, r) => acc + Number(r.total ?? (Number(r.technical_marks ?? 0) + Number(r.hr_marks ?? 0))), 0);
    return Math.round(sum / this.adminTotalResults);
  }

  get userStatusBreakdown(): { label: string; count: number; pct: number; color: string }[] {
    const defs = [
      { id: 1, label: 'Pending',   color: 'bar-slate' },
      { id: 2, label: 'Scheduled', color: 'bar-blue' },
      { id: 3, label: 'Completed', color: 'bar-cyan' },
      { id: 4, label: 'Selected',  color: 'bar-green' },
      { id: 5, label: 'Rejected',  color: 'bar-red' }
    ];
    const total = this.adminTotalUsers || 1;
    return defs.map(d => {
      const count = this.allUsers.filter(u => Number((u as any).interviewStatus ?? 0) === d.id).length;
      return { label: d.label, count, pct: Math.round((count / total) * 100), color: d.color };
    });
  }

  get recentUsers(): AuthUser[] {
    return [...this.allUsers].sort((a, b) => (b.id ?? 0) - (a.id ?? 0)).slice(0, 6);
  }

  get recentInterviews(): any[] {
    return [...this.adminInterviews]
      .sort((a, b) => new Date(b.interviewDateTime || 0).getTime() - new Date(a.interviewDateTime || 0).getTime())
      .slice(0, 6);
  }

  getUserInterviewStatusLabel(status?: number | null): string {
    const map: Record<number, string> = { 1: 'Pending', 2: 'Scheduled', 3: 'Completed', 4: 'Selected', 5: 'Rejected' };
    return map[Number(status)] || 'Pending';
  }

  getUserInterviewStatusClass(status?: number | null): string {
    const map: Record<number, string> = { 1: 'badge-muted', 2: 'badge-blue', 3: 'badge-violet', 4: 'badge-green', 5: 'badge-red' };
    return map[Number(status)] || 'badge-muted';
  }

  goToUsers(): void {
    this.currentSection = 'users';
    this.sidebarOpen = false;
    this.cdr.markForCheck();
  }
  goToSectionRoute(path: string): void { this.router.navigate([path]); }

  // ── Stat counts ───────────────────────────────────────────────────
  getStatCount(s: string): number {
    const map: Record<string, number> = {
      education:  this.educationList.length,
      skills:     this.skillsList.length,
      experience: this.experienceList.length,
      documents:  this.documentList.length,
      results:    this.resultList.length
    };
    return map[s.toLowerCase()] ?? 0;
  }

  getUserDataCount(userId: number, tab: SubDataTab): number {
    return this.userDataCache.get(userId)?.[tab]?.length ?? 0;
  }

  // ── Skill helpers ─────────────────────────────────────────────────
  getSkillLevelWidth(level: string): string {
    const idx = this.SKILL_LEVELS.findIndex(l => l.toLowerCase() === level?.toLowerCase());
    return idx === -1 ? '25%' : `${((idx + 1) / this.SKILL_LEVELS.length) * 100}%`;
  }

  getSkillLevelColor(level: string): string {
    const map: Record<string, string> = {
      beginner: '#fbbf24', intermediate: '#60a5fa',
      advanced: '#34d399', expert: '#f87171'
    };
    return map[level?.toLowerCase()] || '#888';
  }

  // ── Misc helpers ──────────────────────────────────────────────────
  trackById(_: number, item: any): number {
    return item.id || item.educationId || item.documentId || 0;
  }

  getInitials(name?: string | null): string {
    return (name || '').split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
  }

  // ── Navigation ────────────────────────────────────────────────────
  showSection(id: string): void {
    const route = this.ROUTED_SECTIONS[id];
    if (route) {
      this.router.navigate([route]);
      return;
    }
    if (id === 'results') {
      this.router.navigate(['/results']);
      return;
    }
    if (id === 'education') {
      this.router.navigate(['/education']);
      return;
    }
    if (id === 'documents') {
      this.router.navigate(['/documents']);
      return;
    }
    this.currentSection = id;
    this.sidebarOpen = false;
    this.selectedUserForData = null;
    
    // Load data for sections that require user data
    if (id === 'skills') {
      this.loadSkillsData();
    } else if (id === 'experience') {
      this.loadExperienceData();
    }else if (id === 'documents') {
      this.loadDocumentData();
    } else if (id === 'education') {
      this.loadEducationData();
    }

    this.cdr.markForCheck();
  }

  handleTopAction(): void {
    if (this.currentSection === 'users') {
      this.userListComp?.openAdd();
      return;
    }
    if (this.currentSection === 'overview') {
      this.goToUsers();
      return;
    }
    const routes: Record<string, string> = {
      profile:    '/profile',
      education:  '/education',
      skills:     '/skills',
      experience: '/experience',
      documents:  '/documents',
      interview:  '/interview-schedule/add',
      results:    '/results',
      users:      '/user'
    };
    const route = routes[this.currentSection];
    if (route) this.router.navigate([route]);
  }

  goToEducation():  void { this.showSection('education');  }
  goToSkills():     void { this.showSection('skills');     }
  goToExperience(): void { this.showSection('experience'); }
  goToDocuments():  void { this.showSection('documents');  }
  goToResults():    void { this.showSection('results');    }
  goToAddUser():    void { this.showSection('users');      }

  goToInterviewSchedule():     void { this.router.navigate(['/interview-schedule/add']);  }
  goToInterviewScheduleList(): void { this.router.navigate(['/interview-schedule/list']); }
  editInterview(id: number):   void { this.router.navigate(['/interview-schedule/edit', id]); }

  editEducation(id: number):  void { this.router.navigate([`/education/edit/${id}`]);  }
  editSkill(id: number):      void { this.router.navigate([`/skills/edit/${id}`]);     }
  editExperience(id: number): void { this.router.navigate([`/experience/edit/${id}`]); }
  editDocument(id: number):   void { this.router.navigate([`/documents/edit/${id}`]);  }
  editResult(id: number):     void { this.router.navigate([`/results/edit/${id}`]);    }
  editUser(_: number):        void { this.router.navigate(['/user']);                  }

  openSidebar():  void { this.sidebarOpen = true;  this.cdr.markForCheck(); }
  closeSidebar(): void { this.sidebarOpen = false; this.cdr.markForCheck(); }

  refresh(): void {
    this.loadDashboard();
    if (this.currentSection === 'users') {
      this.userListComp?.loadUsers();
    }
  }
  logout(): void { this.auth.logout(); }

  // ── Sub-panel ─────────────────────────────────────────────────────
  viewUserData(user: AuthUser, tab: SubDataTab | 'results'): void {
    this.selectedUserForData = user;
    this.subDataTab = tab;
    this.loadSubPanelData(user.id);
  }

  switchSubTab(tab: string): void {
    this.subDataTab = tab as SubDataTab | 'results';
    if (this.selectedUserForData) this.syncSubArrays(this.selectedUserForData.id);
  }

  closeSubPanel(): void { this.selectedUserForData = null; this.cdr.markForCheck(); }

  // ── User filters ──────────────────────────────────────────────────
  onUserSearch(e: Event):   void { this.userSearchTerm   = (e.target as HTMLInputElement).value;  this.applyFilters(); }
  onRoleFilter(e: Event):   void { this.userRoleFilter   = (e.target as HTMLSelectElement).value; this.applyFilters(); }
  onStatusFilter(e: Event): void { this.userStatusFilter = (e.target as HTMLSelectElement).value; this.applyFilters(); }

  // ── Delete: interview ─────────────────────────────────────────────
  async deleteInterview(id: number): Promise<void> {
    if (!confirm('Delete this interview?')) return;
    this.deletingId = id; this.cdr.markForCheck();
    this.interviewService.delete(id).pipe(takeUntil(this.destroy$)).subscribe({
      next:  () => { this.interviewList = this.interviewList.filter(i => i.id !== id); this.deletingId = null; this.cdr.markForCheck(); },
      error: () => { this.deletingId = null; this.cdr.markForCheck(); }
    });
  }

  // ── Delete: own data ──────────────────────────────────────────────
  async deleteEducation(id: number): Promise<void> {
    if (!confirm('Delete this education record?')) return;
    this.deletingId = id; this.cdr.markForCheck();
    this.dashboardService.deleteEducation(id).pipe(takeUntil(this.destroy$)).subscribe({
      next:  () => { this.educationList  = this.educationList.filter(e => e.educationId !== id);  this.deletingId = null; this.cdr.markForCheck(); },
      error: () => { this.deletingId = null; this.cdr.markForCheck(); }
    });
  }

  async deleteSkill(id: number): Promise<void> {
    if (!confirm('Delete this skill?')) return;
    this.deletingId = id; this.cdr.markForCheck();
    this.dashboardService.deleteSkill(id).pipe(takeUntil(this.destroy$)).subscribe({
      next:  () => { this.skillsList = this.skillsList.filter(s => s.id !== id); this.deletingId = null; this.cdr.markForCheck(); },
      error: () => { this.deletingId = null; this.cdr.markForCheck(); }
    });
  }

  async deleteExperience(id: number): Promise<void> {
    if (!confirm('Delete this experience?')) return;
    this.deletingId = id; this.cdr.markForCheck();
    this.dashboardService.deleteExperience(id).pipe(takeUntil(this.destroy$)).subscribe({
      next:  () => { this.experienceList = this.experienceList.filter(e => e.id !== id); this.deletingId = null; this.cdr.markForCheck(); },
      error: () => { this.deletingId = null; this.cdr.markForCheck(); }
    });
  }

  async deleteDocument(id: number): Promise<void> {
    if (!confirm('Delete this document?')) return;
    this.deletingId = id; this.cdr.markForCheck();
    this.dashboardService.deleteDocument(id).pipe(takeUntil(this.destroy$)).subscribe({
      next:  () => { this.documentList = this.documentList.filter(d => d.documentId !== id); this.deletingId = null; this.cdr.markForCheck(); },
      error: () => { this.deletingId = null; this.cdr.markForCheck(); }
    });
  }

  async deleteResult(id: number): Promise<void> {
    if (!confirm('Delete this result?')) return;
    this.deletingId = id; this.cdr.markForCheck();
    this.dashboardService.deleteResult(id).pipe(takeUntil(this.destroy$)).subscribe({
      next:  () => { this.resultList = this.resultList.filter(r => r.result_id !== id); this.deletingId = null; this.cdr.markForCheck(); },
      error: () => { this.deletingId = null; this.cdr.markForCheck(); }
    });
  }

  async deleteUser(_: number): Promise<void> { this.router.navigate(['/user']); }

  // ── Delete: sub-panel data ────────────────────────────────────────
  async deleteSubEducation(id: number): Promise<void> {
    if (!confirm('Delete this education record?')) return;
    this.deletingId = id; this.cdr.markForCheck();
    this.dashboardService.deleteEducation(id).pipe(takeUntil(this.destroy$)).subscribe({
      next: () => { this.subEducation = this.subEducation.filter(e => e.educationId !== id); this.patchCache('education', id); this.deletingId = null; this.cdr.markForCheck(); },
      error: () => { this.deletingId = null; this.cdr.markForCheck(); }
    });
  }

  async deleteSubSkill(id: number): Promise<void> {
    if (!confirm('Delete this skill?')) return;
    this.deletingId = id; this.cdr.markForCheck();
    this.dashboardService.deleteSkill(id).pipe(takeUntil(this.destroy$)).subscribe({
      next: () => { this.subSkills = this.subSkills.filter(s => s.id !== id); this.patchCache('skills', id); this.deletingId = null; this.cdr.markForCheck(); },
      error: () => { this.deletingId = null; this.cdr.markForCheck(); }
    });
  }

  async deleteSubExperience(id: number): Promise<void> {
    if (!confirm('Delete this experience?')) return;
    this.deletingId = id; this.cdr.markForCheck();
    this.dashboardService.deleteExperience(id).pipe(takeUntil(this.destroy$)).subscribe({
      next: () => { this.subExperience = this.subExperience.filter(e => e.id !== id); this.patchCache('experience', id); this.deletingId = null; this.cdr.markForCheck(); },
      error: () => { this.deletingId = null; this.cdr.markForCheck(); }
    });
  }

  async deleteSubDocument(id: number): Promise<void> {
    if (!confirm('Delete this document?')) return;
    this.deletingId = id; this.cdr.markForCheck();
    this.dashboardService.deleteDocument(id).pipe(takeUntil(this.destroy$)).subscribe({
      next: () => { this.subDocuments = this.subDocuments.filter(d => d.documentId !== id); this.patchCache('documents', id); this.deletingId = null; this.cdr.markForCheck(); },
      error: () => { this.deletingId = null; this.cdr.markForCheck(); }
    });
  }

  async deleteSubResult(id: number): Promise<void> {
    if (!confirm('Delete this result?')) return;
    this.deletingId = id; this.cdr.markForCheck();
    this.dashboardService.deleteResult(id).pipe(takeUntil(this.destroy$)).subscribe({
      next: () => { this.subResults = this.subResults.filter(r => r.result_id !== id); this.patchCache('results', id); this.deletingId = null; this.cdr.markForCheck(); },
      error: () => { this.deletingId = null; this.cdr.markForCheck(); }
    });
  }

  // ── Private helpers ───────────────────────────────────────────────
  private loadDashboard(): void {
    if (!this.user?.id) return;
    this.loading = true;
    this.cdr.markForCheck();

    const isAdmin = this.isAdminOrHR();

    const dashboard$ = isAdmin
      ? of(null)
      : this.dashboardService
          .getCompleteDashboard(this.user.id)
          .pipe(catchError(err => { console.error(err); return of(null); }));

    const users$ = isAdmin
      ? this.dashboardService.getAllUsers().pipe(catchError(err => { console.error('Error loading users:', err); return of([]); }))
      : of([]);

    const interviews$ = isAdmin
      ? of([])
      : this.interviewService
          .getAll(this.user.id)
          .pipe(catchError(() => of([])));

    const adminInterviews$ = isAdmin
      ? this.http.get<any[]>('/api/InterviewSchedule/get-all').pipe(catchError(() => of([])))
      : of([]);

    const adminResults$ = isAdmin
      ? this.http.get<any[]>('/api/Result/GetAllResult').pipe(catchError(() => of([])))
      : of([]);

    const adminExperiences$ = isAdmin
      ? this.http.get<any[]>('/api/Experience/Select').pipe(catchError(() => of([])))
      : of([]);

    forkJoin({
      dashboard: dashboard$,
      users: users$,
      interviews: interviews$,
      adminInterviews: adminInterviews$,
      adminResults: adminResults$,
      adminExperiences: adminExperiences$
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: ({ dashboard, users, interviews, adminInterviews, adminResults, adminExperiences }) => {
          if (dashboard) {
            this.educationList  = dashboard.education  ?? [];
            this.skillsList     = dashboard.skills     ?? [];
            this.experienceList = dashboard.experience ?? [];
            this.documentList   = dashboard.documents  ?? [];
            this.resultList     = dashboard.results    ?? [];
          }
          this.interviewList = interviews ?? [];
          this.allUsers = (users ?? []).map((u: any) => ({
            ...this.mapUserFromAPI(u),
            interviewStatus: u.interviewStatus ?? u.InterviewStatus ?? 1
          }));
          this.filteredUsers = [...this.allUsers];
          this.adminInterviews = Array.isArray(adminInterviews) ? adminInterviews : [];
          this.adminResults = Array.isArray(adminResults) ? adminResults : [];
          this.adminExperienceCount = Array.isArray(adminExperiences) ? adminExperiences.length : 0;
          this.loading = false;
          this.cdr.markForCheck();
        },
        error: (err) => { console.error('Dashboard loading error:', err); this.loading = false; this.cdr.markForCheck(); }
      });
  }

  private loadInterviewData(): void {
    if (!this.user?.id) return;
    this.loading = true; this.cdr.markForCheck();
    this.interviewService.getAll(this.user.id).pipe(takeUntil(this.destroy$)).subscribe({
      next: (data) => { this.interviewList = data; this.loading = false; this.cdr.markForCheck(); },
      error: () => { this.loading = false; this.cdr.markForCheck(); }
    });
  }

  private loadEducationData(): void {
    if (!this.user?.id) return;
    this.loading = true; this.cdr.markForCheck();
    this.dashboardService.getEducationByUserId(this.user.id).pipe(takeUntil(this.destroy$)).subscribe({
      next: (data: any[]) => { this.educationList = data; this.loading = false; this.cdr.markForCheck(); },
      error: () => { this.loading = false; this.cdr.markForCheck(); }
    });
  }

  private loadSkillsData(): void {
    if (!this.user?.id) return;
    this.loading = true; this.cdr.markForCheck();
    this.dashboardService.getSkillsByUserId(this.user.id).pipe(takeUntil(this.destroy$)).subscribe({
      next: (data: any[]) => { this.skillsList = data ?? []; this.loading = false; this.cdr.markForCheck(); },
      error: () => { this.loading = false; this.cdr.markForCheck(); }
    });
  }

  private loadExperienceData(): void {
    if (!this.user?.id) return;
    this.loading = true; this.cdr.markForCheck();
    this.dashboardService.getExperienceByUserId(this.user.id).pipe(takeUntil(this.destroy$)).subscribe({
      next: (data: any[]) => { this.experienceList = data ?? []; this.loading = false; this.cdr.markForCheck(); },
      error: () => { this.loading = false; this.cdr.markForCheck(); }
    });
  }

  private loadDocumentData(): void {
    if (!this.user?.id) return;
    this.loading = true; this.cdr.markForCheck();
    this.dashboardService.getDocumentsByUserId(this.user.id).pipe(takeUntil(this.destroy$)).subscribe({
      next: (data: any[]) => { this.documentList = data; this.loading = false; this.cdr.markForCheck(); },
      error: () => { this.loading = false; this.cdr.markForCheck(); }
    });
  }

  private loadSubPanelData(userId: number): void {
    if (this.userDataCache.has(userId)) { this.syncSubArrays(userId); return; }
    this.dashboardService.getCompleteDashboard(userId)
      .pipe(catchError(() => of(null)), takeUntil(this.destroy$))
      .subscribe(data => {
        this.userDataCache.set(userId, {
          education:  data?.education  ?? [],
          skills:     data?.skills     ?? [],
          experience: data?.experience ?? [],
          documents:  data?.documents  ?? [],
          results:    data?.results    ?? []
        });
        this.syncSubArrays(userId);
      });
  }

  private syncSubArrays(userId: number): void {
    const c = this.userDataCache.get(userId);
    if (!c) return;
    this.subEducation  = [...c.education];
    this.subSkills     = [...c.skills];
    this.subExperience = [...c.experience];
    this.subDocuments  = [...c.documents];
    this.subResults    = [...c.results];
    this.cdr.markForCheck();
  }

  private applyFilters(): void {
    const t = this.userSearchTerm.toLowerCase();
    this.filteredUsers = this.allUsers.filter(u =>
      (!t || u.name?.toLowerCase().includes(t) || u.email?.toLowerCase().includes(t)) &&
      (!this.userRoleFilter   || u.role   === this.userRoleFilter) &&
      (!this.userStatusFilter || u.status === this.userStatusFilter)
    );
    this.cdr.markForCheck();
  }

  private patchCache(tab: SubDataTab | 'results', id: number): void {
    if (!this.selectedUserForData) return;
    const cache = this.userDataCache.get(this.selectedUserForData.id);
    if (!cache) return;
    if (tab === 'education') {
      cache[tab] = (cache[tab] as any[]).filter((x: any) => x.educationId !== id) as Education[];
    } else if (tab === 'documents') {
      cache[tab] = (cache[tab] as any[]).filter((x: any) => x.documentId !== id) as Document[];
    } else if (tab === 'results') {
      cache[tab] = (cache[tab] as any[]).filter((x: any) => x.result_id !== id) as Result[];
    } else {
      cache[tab] = (cache[tab] as any[]).filter((x: any) => x.id !== id) as Skill[] & Experience[];
    }
  }

  private mapUserFromAPI(raw: any): AuthUser {
    const roleId    = raw.roleId    ?? raw.RoleId    ?? 2;
    const firstName = raw.firstName ?? raw.FirstName ?? '';
    const lastName  = raw.lastName  ?? raw.LastName  ?? '';
    return {
      id:              raw.id              ?? raw.Id,
      username:        raw.username        ?? raw.Username        ?? '',
      email:           raw.email           ?? raw.Email           ?? '',
      firstName,
      lastName,
      gender:          raw.gender          ?? raw.Gender          ?? null,
      phonenumber:     raw.phoneNumber     ?? raw.PhoneNumber     ?? null,
      dataOfBirth:     raw.dateOfBirth     ?? raw.DateOfBirth     ?? null,
      address:         raw.address         ?? raw.Address         ?? null,
      countryId:       raw.countryId       ?? raw.CountryId       ?? null,
      stateId:         raw.stateId         ?? raw.StateId         ?? null,
      city:            raw.city            ?? raw.City            ?? null,
      roleId,
      role:            this.normalizeRoleName(raw.role ?? raw.Role ?? raw.roleName ?? raw.RoleName) ?? this.getRoleName(roleId),
      offerCTC:        raw.offerCTC        ?? raw.OfferCTC        ?? null,
      totalExperience: raw.totalExperience ?? raw.TotalExperience ?? null,
      createdDateTime: raw.createdDateTime ?? raw.CreatedDateTime ?? null,
      status:          raw.status          ?? 'Active',
      name:            `${firstName} ${lastName}`.trim() || (raw.username ?? raw.Username ?? ''),
    };
  }

  private getRoleName(roleId: number): string {
    const map: Record<number, string> = { 1: 'Admin', 2: 'Candidate' };
    return map[roleId] ?? 'Candidate';
  }

  private normalizeRoleName(role: unknown): string | null {
    const value = String(role ?? '').trim().toLowerCase();
    if (!value) return null;
    if (value === 'admin') return 'Admin';
    if (value === 'hr' || value === 'human resources') return 'HR';
    if (value === 'candidate') return 'Candidate';
    if (value === 'employer' || value === 'manager') return 'Employer';
    return null;
  }
}
