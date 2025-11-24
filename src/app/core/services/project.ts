import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface DocumentFileDto {
  id: string;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
}

export interface AnnotationDto {
  id: string;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  selectedText: string;
  recommendation: string;
  createdAt: string;
}

export interface UserDto {
  firstName: string;
  lastName: string;
  email: string;
}

export interface AnalysisProjectDto {
  id: string;
  title: string;
  clientName: string;
  createdAt: string;
  updatedAt: string;
  document: DocumentFileDto | null;
}

export interface AnalysisProjectDetailsDto {
  id: string;
  title: string;
  clientName: string;
  createdAt: string;
  updatedAt: string;
  owner: UserDto;
  document: DocumentFileDto | null;
  annotations: AnnotationDto[];
}

export interface CreateProjectDto {
  title: string;
  clientName?: string;
}

export interface UpsertAnnotationDto {
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  selectedText?: string;
  recommendation: string;
}

@Injectable({
  providedIn: 'root'
})
export class ProjectService {
  private http = inject(HttpClient);
  private readonly API_URL = 'http://localhost:8080/api/projects';

  list(): Observable<AnalysisProjectDto[]> {
    return this.http.get<AnalysisProjectDto[]>(this.API_URL);
  }

  create(data: CreateProjectDto): Observable<AnalysisProjectDto> {
    return this.http.post<AnalysisProjectDto>(this.API_URL, data);
  }

  getDetails(id: string): Observable<AnalysisProjectDetailsDto> {
    return this.http.get<AnalysisProjectDetailsDto>(`${this.API_URL}/${id}`);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.API_URL}/${id}`);
  }

  uploadDocument(projectId: string, file: File): Observable<DocumentFileDto> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<DocumentFileDto>(`${this.API_URL}/${projectId}/document`, formData);
  }

  downloadDocumentBlob(projectId: string): Observable<Blob> {
    return this.http.get(`${this.API_URL}/${projectId}/document`, {
      responseType: 'blob'
    });
  }

  createAnnotation(projectId: string, data: UpsertAnnotationDto): Observable<AnnotationDto> {
    return this.http.post<AnnotationDto>(`${this.API_URL}/${projectId}/annotations`, data);
  }

  deleteAnnotation(projectId: string, annotationId: string): Observable<void> {
    return this.http.delete<void>(`${this.API_URL}/${projectId}/annotations/${annotationId}`);
  }
  
  downloadReportBlob(projectId: string): Observable<Blob> {
    return this.http.get(`${this.API_URL}/${projectId}/report`, {
      responseType: 'blob'
    });
  }
}