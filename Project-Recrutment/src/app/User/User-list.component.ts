import { ChangeDetectorRef, Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UserService } from '../service/User.Service';  // ← service folder
import { AuthService } from '../service/auth.service'; // ← auth folder
import { UserModel, UpdatePasswordDTO, ApiResponse } from './User.model';
import { UserDataModalComponent } from './user-data-modal.component';
import { Router } from '@angular/router';

@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [CommonModule, FormsModule, UserDataModalComponent],
  templateUrl: './User-list.component.html',
  styleUrls: ['./User-list.component.css']
})
export class UserListComponent implements OnInit {
  @Input() embedded = false;

  users: UserModel[] = [];
  filtered: UserModel[] = [];
  loading = false;
  searchText = '';
  showFilters = false;

  roleFilter = '';
  statusFilter = '';
  genderFilter = '';
  cityFilter = '';
  minCTC: number | null = null;
  maxCTC: number | null = null;
  minExp: number | null = null;
  maxExp: number | null = null;
  sortPreset = 'id:asc';
  cityOptions: string[] = [];

  currentPage = 1;
  pageSize = 8;

  sortField = 'id';
  sortDir: 'asc' | 'desc' = 'asc';

  showFormModal = false;
  showDeleteModal = false;
  showPasswordModal = false;
  isEditMode = false;

  selectedUser: UserModel | null = null;
  manageUser: UserModel | null = null;

  formData: UserModel = this.emptyUser();

  passwordForm: UpdatePasswordDTO = {
    userId: 0,
    newPassword: '',
    confirmPassword: ''
  };

  toast: { message: string; type: 'success' | 'error' } | null = null;

  // Current logged-in user info
  currentUserId = 0;
  currentUserRole = '';

  roleMap: Record<number, string> = {
    1: 'Admin',
    2: 'Candidate'
  };

  statusMap: Record<number, string> = {
    1: 'Pending',
    2: 'Scheduled',
    3: 'Completed',
    4: 'Selected',
    5: 'Rejected'
  };

  genderOptions = ['Male', 'Female', 'Other'];

  constructor(
    private userService: UserService,
    private authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    // Get current logged-in user
    const user = this.authService.getUser();
    if (user) {
      this.currentUserId = user.id;
      this.currentUserRole = user.role; // 'HR', 'Admin', 'Candidate', etc.
      this.loadUsers();
    } else {
      alert('Please login first');
      this.router.navigate(['/login']);
    }
  }

  emptyUser(): UserModel {
    return {
      id: 0,
      username: '',
      password: '',
      email: '',
      firstName: '',
      lastName: '',
      gender: 'Male',
      phoneNumber: undefined,
      dateOfBirth: '',
      address: '',
      countryId: undefined,
      stateId: undefined,
      city: '',
      roleId: 2,
      offerCTC: 0,
      interviewStatus: 1,
      totalExperience: undefined,
      createdDateTime: new Date().toISOString()
    };
  }

  loadUsers(): void {
    this.loading = true;
    this.cdr.detectChanges();

    this.userService.getUsers().subscribe({
      next: (data: UserModel[]) => {
        // Filter based on role
        if (this.currentUserRole === 'HR' || this.currentUserRole === 'Admin') {
          // HR/Admin sees all users
          this.users = data;
        } else {
          // Candidate/Other roles see only themselves
          this.users = data.filter(u => u.id === this.currentUserId);
        }

        const cities = new Set<string>();
        for (const u of this.users) {
          const c = String(u.city ?? '').trim();
          if (c) cities.add(c);
        }
        this.cityOptions = Array.from(cities).sort((a, b) => a.localeCompare(b));

        this.applyFilter();
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.showToast('Failed to load users', 'error');
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  applyFilter(): void {

    let data = [...this.users];

    if (this.searchText.trim()) {
      const q = this.searchText.toLowerCase().trim();
      data = data.filter(u =>
        u.username?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.firstName?.toLowerCase().includes(q) ||
        u.lastName?.toLowerCase().includes(q) ||
        `${u.firstName ?? ''} ${u.lastName ?? ''}`.toLowerCase().includes(q) ||
        String(u.phoneNumber ?? '').includes(q) ||
        u.city?.toLowerCase().includes(q)
      );
    }

    if (this.roleFilter) {
      const rId = Number(this.roleFilter);
      data = data.filter(u => Number(u.roleId) === rId);
    }

    if (this.statusFilter) {
      const sId = Number(this.statusFilter);
      data = data.filter(u => Number(u.interviewStatus ?? 1) === sId);
    }

    if (this.genderFilter) {
      const g = this.genderFilter.toLowerCase();
      data = data.filter(u => String(u.gender ?? '').toLowerCase() === g);
    }

    if (this.cityFilter) {
      const c = this.cityFilter.toLowerCase();
      data = data.filter(u => String(u.city ?? '').trim().toLowerCase() === c);
    }

    if (this.minCTC !== null && this.minCTC !== undefined && String(this.minCTC) !== '') {
      const min = Number(this.minCTC);
      if (!Number.isNaN(min)) data = data.filter(u => Number(u.offerCTC ?? 0) >= min);
    }

    if (this.maxCTC !== null && this.maxCTC !== undefined && String(this.maxCTC) !== '') {
      const max = Number(this.maxCTC);
      if (!Number.isNaN(max)) data = data.filter(u => Number(u.offerCTC ?? 0) <= max);
    }

    if (this.minExp !== null && this.minExp !== undefined && String(this.minExp) !== '') {
      const min = Number(this.minExp);
      if (!Number.isNaN(min)) data = data.filter(u => Number(u.totalExperience ?? 0) >= min);
    }

    if (this.maxExp !== null && this.maxExp !== undefined && String(this.maxExp) !== '') {
      const max = Number(this.maxExp);
      if (!Number.isNaN(max)) data = data.filter(u => Number(u.totalExperience ?? 0) <= max);
    }

    const numericFields = new Set(['id', 'offerCTC', 'totalExperience', 'roleId', 'interviewStatus']);
    data.sort((a: any, b: any) => {
      if (numericFields.has(this.sortField)) {
        const av = Number(a[this.sortField] ?? 0);
        const bv = Number(b[this.sortField] ?? 0);
        return this.sortDir === 'asc' ? av - bv : bv - av;
      }
      const av = String(a[this.sortField] ?? '').toLowerCase();
      const bv = String(b[this.sortField] ?? '').toLowerCase();
      if (av < bv) return this.sortDir === 'asc' ? -1 : 1;
      if (av > bv) return this.sortDir === 'asc' ? 1 : -1;
      return 0;
    });

    this.filtered = data;
    this.currentPage = 1;
    this.cdr.detectChanges();
  }

  onSortPresetChange(): void {
    const [field, dir] = this.sortPreset.split(':');
    this.sortField = field || 'id';
    this.sortDir = dir === 'desc' ? 'desc' : 'asc';
    this.applyFilter();
  }

  clearFilters(): void {
    this.searchText = '';
    this.roleFilter = '';
    this.statusFilter = '';
    this.genderFilter = '';
    this.cityFilter = '';
    this.minCTC = null;
    this.maxCTC = null;
    this.minExp = null;
    this.maxExp = null;
    this.sortPreset = 'id:asc';
    this.sortField = 'id';
    this.sortDir = 'asc';
    this.applyFilter();
  }

  get activeFilterCount(): number {
    let count = 0;
    if (this.searchText.trim()) count++;
    if (this.roleFilter) count++;
    if (this.statusFilter) count++;
    if (this.genderFilter) count++;
    if (this.cityFilter) count++;
    if (this.minCTC !== null && String(this.minCTC) !== '') count++;
    if (this.maxCTC !== null && String(this.maxCTC) !== '') count++;
    if (this.minExp !== null && String(this.minExp) !== '') count++;
    if (this.maxExp !== null && String(this.maxExp) !== '') count++;
    return count;
  }

  get paginatedUsers(): UserModel[] {

    const start = (this.currentPage - 1) * this.pageSize;

    return this.filtered.slice(start, start + this.pageSize);
  }

  get totalPages(): number {
    return Math.ceil(this.filtered.length / this.pageSize);
  }

  get pages(): number[] {
    const windowSize = 7;
    if (this.totalPages <= windowSize) {
      return Array.from({ length: this.totalPages }, (_, i) => i + 1);
    }
    const half = Math.floor(windowSize / 2); // 3
    let start = this.currentPage - half;
    let end = start + windowSize - 1;
    if (start < 1) {
      start = 1;
      end = windowSize;
    } else if (end > this.totalPages) {
      end = this.totalPages;
      start = end - windowSize + 1;
    }
    const result: number[] = [];
    for (let i = start; i <= end; i++) {
      result.push(i);
    }
    return result;
  }

  get hasPrevBlock(): boolean {
    return this.currentPage > 1;
  }

  get hasNextBlock(): boolean {
    return this.currentPage < this.totalPages;
  }

  prevBlock(): void {
    this.currentPage = Math.max(1, this.currentPage - 7);
    this.cdr.detectChanges();
  }

  nextBlock(): void {
    this.currentPage = Math.min(this.totalPages, this.currentPage + 7);
    this.cdr.detectChanges();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
    this.cdr.detectChanges();
  }

  handleSort(field: string): void {

    if (this.sortField === field) {
      this.sortDir = this.sortDir === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortField = field;
      this.sortDir = 'asc';
    }
    this.sortPreset = `${this.sortField}:${this.sortDir}`;

    this.applyFilter();
  }

  openAdd(): void {
    // Only HR/Admin can add new users
    if (this.currentUserRole !== 'HR' && this.currentUserRole !== 'Admin') {
      this.showToast('Only HR can add new users', 'error');
      return;
    }

    this.formData = this.emptyUser();
    this.isEditMode = false;
    this.showFormModal = true;
    this.cdr.detectChanges();
  }

  openEdit(user: UserModel): void {
    // Users can only edit themselves (or HR can edit anyone)
    if (this.currentUserId !== user.id && this.currentUserRole !== 'HR' && this.currentUserRole !== 'Admin') {
      this.showToast('You can only edit your own profile', 'error');
      return;
    }

    this.formData = {
      ...user,
      dateOfBirth: user.dateOfBirth?.split('T')[0] ?? '',
      password: user.password ?? ''
    };

    this.isEditMode = true;
    this.showFormModal = true;
    this.cdr.detectChanges();
  }

  openDelete(user: UserModel): void {
    // Only HR/Admin can delete
    if (this.currentUserRole !== 'HR' && this.currentUserRole !== 'Admin') {
      this.showToast('Only HR can delete users', 'error');
      return;
    }

    this.selectedUser = user;
    this.showDeleteModal = true;
  }

  openPassword(user: UserModel): void {
    // Users can only change their own password (or HR can change anyone's)
    if (this.currentUserId !== user.id && this.currentUserRole !== 'HR' && this.currentUserRole !== 'Admin') {
      this.showToast('You can only change your own password', 'error');
      return;
    }

    this.passwordForm = {
      userId: user.id,
      newPassword: '',
      confirmPassword: ''
    };

    this.showPasswordModal = true;
  }

  private toNumberOrUndefined(value: any): number | undefined {
    if (value === null || value === undefined || value === '') return undefined;
    const n = Number(value);
    return Number.isNaN(n) ? undefined : n;
  }

  private toNumberOrZero(value: any): number {
    const n = Number(value);
    return Number.isNaN(n) ? 0 : n;
  }

  private isSuccessResponse(res: any): boolean {
    if (!res) return true;
    return res.status === 1 || res.status === 200 || res.success === true || res.isSuccess === true;
  }

  submitForm(): void {

    if (!this.formData.firstName?.trim() ||
        !this.formData.lastName?.trim() ||
        !this.formData.username?.trim() ||
        !this.formData.email?.trim() ||
        !this.formData.dateOfBirth) {
      this.showToast('Please fill all required fields', 'error');
      return;
    }

    if (!this.isEditMode && !this.formData.password?.trim()) {
      this.showToast('Password is required', 'error');
      return;
    }

    const dateOfBirth = this.formData.dateOfBirth.includes('T')
      ? this.formData.dateOfBirth
      : `${this.formData.dateOfBirth}T00:00:00`;

    const payload: UserModel = {
      ...this.formData,
      roleId: this.toNumberOrZero(this.formData.roleId),
      offerCTC: this.toNumberOrZero(this.formData.offerCTC),
      interviewStatus: this.toNumberOrUndefined(this.formData.interviewStatus),
      countryId: this.toNumberOrUndefined(this.formData.countryId),
      stateId: this.toNumberOrUndefined(this.formData.stateId),
      totalExperience: this.toNumberOrUndefined(this.formData.totalExperience),
      phoneNumber: this.toNumberOrUndefined(this.formData.phoneNumber),
      dateOfBirth
    };

    const call = this.isEditMode
      ? this.userService.updateUser(payload)
      : this.userService.insertUser(payload);

    call.subscribe({
      next: (res: ApiResponse | any) => {

        if (this.isSuccessResponse(res)) {

          this.showToast(
            this.isEditMode
              ? 'User updated successfully!'
              : 'User added successfully!'
          );

          this.showFormModal = false;
          this.loadUsers();
          this.cdr.detectChanges();

        } else {

          this.showToast(res?.message || 'Failed', 'error');
        }
      },

      error: (err) => this.showToast(err?.error?.message || err?.message || 'Network error', 'error')
    });
  }

  confirmDelete(): void {

    if (!this.selectedUser) return;

    this.userService.deleteUser(this.selectedUser.id).subscribe({

      next: (res: ApiResponse | any) => {

        if (this.isSuccessResponse(res)) {

          this.showToast('User deleted!');
          this.showDeleteModal = false;
          this.loadUsers();
          this.cdr.detectChanges();

        } else {

          this.showToast(res?.message || 'Failed', 'error');
        }
      },

      error: (err) => this.showToast(err?.error?.message || err?.message || 'Network error', 'error')
    });
  }

  submitPassword(): void {

    this.userService.updatePassword(this.passwordForm).subscribe({

      next: (res: ApiResponse | any) => {

        if (this.isSuccessResponse(res)) {

          this.showToast('Password updated!');
          this.showPasswordModal = false;
          this.cdr.detectChanges();

        } else {

          this.showToast(res?.message || 'Failed', 'error');
        }
      },

      error: (err) => this.showToast(err?.error?.message || err?.message || 'Network error', 'error')
    });
  }

  showToast(message: string, type: 'success' | 'error' = 'success'): void {

    this.toast = { message, type };
    this.cdr.detectChanges();

    setTimeout(() => {
      this.toast = null;
      this.cdr.detectChanges();
    }, 3000);
  }

  avatarColor(name: string = ''): string {

    const colors = [
      '#6366f1','#8b5cf6','#ec4899','#f59e0b',
      '#10b981','#3b82f6','#ef4444','#14b8a6'
    ];

    return colors[(name.charCodeAt(0) || 0) % colors.length];
  }

  roleColor(id: number): string {

    const map: Record<number, string> = {
      1: '#ef4444',
      2: '#f59e0b',
      3: '#6366f1',
      4: '#10b981'
    };

    return map[id] || '#64748b';
  }

  statusClass(s: number): string {

    const map: Record<number, string> = {
      1: 'status-pending',
      2: 'status-scheduled',
      3: 'status-completed',
      4: 'status-passed',
      5: 'status-rejected'
    };

    return map[s] ?? 'status-pending';
  }

  get totalUsers(): number {
    return this.users.length;
  }

  get totalCandidates(): number {
    return this.users.filter(u => u.roleId === 2).length;
  }

  get totalHR(): number {
    return this.users.filter(u => u.roleId === 1).length;
  }

  get totalPassed(): number {
    return this.users.filter(u => u.interviewStatus === 4).length;
  }

  // Check if current user is HR/Admin (for showing add button etc)
  get isHR(): boolean {
    return this.currentUserRole === 'HR' || this.currentUserRole === 'Admin';
  }

  goBack(): void {
    this.router.navigate([this.isHR ? '/dashboard' : '/dashboard/profile']);
  }

  openManage(user: UserModel): void {
    this.manageUser = user;
  }

  closeManage(): void {
    this.manageUser = null;
  }

  logout(): void {
    this.authService.logout();
  }
}
