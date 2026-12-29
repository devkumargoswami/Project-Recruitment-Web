import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { UserModel } from '../User/User.model';
import { AuthService } from './auth.service';

export interface UserProfile extends UserModel {}

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private base = '/api/User';

  constructor(private http: HttpClient, private auth: AuthService) {}

  getProfile(): Observable<UserProfile> {
    const session = this.auth.getUser();
    const userId = Number(session?.id ?? 0);

    return this.http.get<UserProfile[]>(`${this.base}/list`).pipe(
      map(users => {
        const match = (users || []).find(u => Number(u.id) === userId);
        if (match) return match;
        if (session) return this.fromSession(session);
        throw new Error('User profile not found');
      }),
      catchError(() => {
        if (session) return of(this.fromSession(session));
        throw new Error('Failed to load profile');
      })
    );
  }

  updateProfile(profile: Partial<UserProfile>): Observable<any> {
    const updateData = {
      id: Number(profile.id),
      username: profile.username?.trim(),
      password: profile.password?.trim() || null,
      email: profile.email?.trim(),
      firstName: profile.firstName?.trim(),
      lastName: profile.lastName?.trim(),
      gender: profile.gender || '',
      phoneNumber: profile.phoneNumber && Number(profile.phoneNumber) > 0 ? Number(profile.phoneNumber) : null,
      dateOfBirth: profile.dateOfBirth && !String(profile.dateOfBirth).includes('T')
        ? `${profile.dateOfBirth}T00:00:00`
        : profile.dateOfBirth,
      address: profile.address || '',
      countryId: profile.countryId && Number(profile.countryId) > 0 ? Number(profile.countryId) : null,
      stateId: profile.stateId && Number(profile.stateId) > 0 ? Number(profile.stateId) : null,
      city: profile.city || '',
      roleId: Number(profile.roleId ?? 2),
      offerCTC: Number(profile.offerCTC ?? 0),
      interviewStatus: profile.interviewStatus && Number(profile.interviewStatus) > 0 ? Number(profile.interviewStatus) : null,
      totalExperience: profile.totalExperience !== null && profile.totalExperience !== undefined && String(profile.totalExperience) !== ''
        ? Number(profile.totalExperience)
        : null,
      createdDateTime: profile.createdDateTime || new Date().toISOString()
    };

    return this.http.put<any>(`${this.base}/update`, updateData);
  }

  updatePassword(userId: number, newPassword: string): Observable<any> {
    return this.http.post<any>(`${this.base}/update-password`, {
      userId,
      newPassword,
      confirmPassword: newPassword
    });
  }

  private fromSession(s: any): UserProfile {
    return {
      id: Number(s.id),
      username: s.username ?? '',
      email: s.email ?? '',
      firstName: s.firstName ?? '',
      lastName: s.lastName ?? '',
      gender: s.gender ?? '',
      phoneNumber: s.phonenumber ?? s.phoneNumber ?? undefined,
      dateOfBirth: s.dataOfBirth ?? s.dateOfBirth ?? '',
      address: s.address ?? '',
      countryId: s.countryId ?? undefined,
      stateId: s.stateId ?? undefined,
      city: s.city ?? '',
      roleId: Number(s.roleId ?? 2),
      offerCTC: Number(s.offerCTC ?? 0),
      interviewStatus: s.interviewStatus ?? undefined,
      totalExperience: s.totalExperience ?? undefined,
      createdDateTime: s.createdDateTime ?? undefined
    };
  }
}
