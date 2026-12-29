import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { forkJoin, of } from 'rxjs';
import { ProfileService, UserProfile } from '../service/profile.service';
import { AuthService } from '../service/auth.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css']
})
export class ProfileComponent implements OnInit {

  profileForm!: FormGroup;
  user!: UserProfile;
  loading = false;
  saving = false;
  successMessage = '';
  errorMessage = '';

  constructor(
    private fb: FormBuilder,
    private profileService: ProfileService,
    private authService: AuthService,
    private router: Router
  ) {
    this.profileForm = this.fb.group({
      id: [''],
      username: ['', Validators.required],
      password: [''],
      email: ['', [Validators.required, Validators.email]],
      firstName: ['', Validators.required],
      lastName: ['', Validators.required],
      gender: [''],
      phoneNumber: [''],
      dateOfBirth: ['', Validators.required],
      address: [''],
      countryId: [''],
      stateId: [''],
      city: [''],
      totalExperience: [''],
      createdDateTime: ['']
    });
  }

  ngOnInit(): void {
    if (!this.authService.getUser()) {
      this.router.navigate(['/login']);
      return;
    }
    this.loadProfile();
  }

  loadProfile(): void {
    this.loading = true;
    this.errorMessage = '';

    this.profileService.getProfile().subscribe({
      next: (res) => {
        this.user = res;
        const dob = res.dateOfBirth ? String(res.dateOfBirth).split('T')[0] : '';
        this.profileForm.patchValue({
          id: res.id,
          username: res.username ?? '',
          password: '',
          email: res.email ?? '',
          firstName: res.firstName ?? '',
          lastName: res.lastName ?? '',
          gender: res.gender ?? '',
          phoneNumber: res.phoneNumber ?? '',
          dateOfBirth: dob && !dob.startsWith('0001-') ? dob : '',
          address: res.address ?? '',
          countryId: res.countryId ?? '',
          stateId: res.stateId ?? '',
          city: res.city ?? '',
          totalExperience: res.totalExperience ?? '',
          createdDateTime: res.createdDateTime ?? ''
        });
        this.loading = false;
      },
      error: (err) => {
        console.error('Profile load error:', err);
        this.errorMessage = 'Failed to load profile';
        this.loading = false;
      }
    });
  }

  onSubmit(): void {
    if (this.profileForm.invalid || !this.user) {
      this.profileForm.markAllAsTouched();
      this.errorMessage = 'Please fill all required fields correctly.';
      return;
    }

    this.saving = true;
    this.successMessage = '';
    this.errorMessage = '';

    const formData = this.profileForm.getRawValue();
    const newPassword = String(formData.password ?? '').trim();

    const updateData: Partial<UserProfile> = {
      id: this.user.id,
      username: formData.username,
      email: formData.email,
      firstName: formData.firstName,
      lastName: formData.lastName,
      gender: formData.gender || '',
      phoneNumber: formData.phoneNumber ? Number(formData.phoneNumber) : undefined,
      dateOfBirth: formData.dateOfBirth,
      address: formData.address || '',
      countryId: formData.countryId ? Number(formData.countryId) : undefined,
      stateId: formData.stateId ? Number(formData.stateId) : undefined,
      city: formData.city || '',
      roleId: this.user.roleId,
      offerCTC: this.user.offerCTC ?? 0,
      interviewStatus: this.user.interviewStatus,
      totalExperience: formData.totalExperience !== '' && formData.totalExperience !== null
        ? Number(formData.totalExperience)
        : undefined,
      createdDateTime: this.user.createdDateTime
    };

    const profile$ = this.profileService.updateProfile(updateData);
    const pwd$ = newPassword
      ? this.profileService.updatePassword(this.user.id, newPassword)
      : of(null);

    forkJoin({ profile: profile$, pwd: pwd$ }).subscribe({
      next: () => {
        this.authService.updateStoredUser({
          username: updateData.username,
          email: updateData.email,
          firstName: updateData.firstName,
          lastName: updateData.lastName,
          gender: updateData.gender || null,
          phonenumber: updateData.phoneNumber ?? null,
          dataOfBirth: updateData.dateOfBirth ? `${updateData.dateOfBirth}T00:00:00` : null,
          address: updateData.address || null,
          countryId: updateData.countryId ?? null,
          stateId: updateData.stateId ?? null,
          city: updateData.city || null,
          totalExperience: updateData.totalExperience ?? null
        });
        this.successMessage = newPassword
          ? 'Profile and password updated successfully!'
          : 'Profile updated successfully!';
        this.profileForm.patchValue({ password: '' });
        this.saving = false;
        this.loadProfile();
      },
      error: (err) => {
        console.error('Profile update error:', err);
        this.errorMessage = 'Update failed: ' + (err.error?.message || err.message || 'Unknown error');
        this.saving = false;
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/dashboard']);
  }

  get initials(): string {
    const fn = this.user?.firstName || this.profileForm?.get('firstName')?.value || '';
    const ln = this.user?.lastName || this.profileForm?.get('lastName')?.value || '';
    return `${fn[0] ?? ''}${ln[0] ?? ''}`.toUpperCase() || 'U';
  }

  get roleLabel(): string {
    return this.user?.roleId === 1 ? 'Admin' : 'Candidate';
  }

  get roleBadgeClass(): string {
    return this.user?.roleId === 1 ? 'badge-blue' : 'badge-green';
  }

  get fullName(): string {
    const fn = this.profileForm?.get('firstName')?.value || this.user?.firstName || '';
    const ln = this.profileForm?.get('lastName')?.value || this.user?.lastName || '';
    return `${fn} ${ln}`.trim() || this.user?.username || 'User';
  }
}
