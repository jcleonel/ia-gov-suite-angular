import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { 
  ProjectService, 
  AnalysisProjectDetailsDto, 
  AnnotationDto 
} from '../../../core/services/project';

@Component({
  selector: 'app-project-detail',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './project-detail.html',
  styleUrl: './project-detail.scss'
})
export class ProjectDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private projectService = inject(ProjectService);
  private sanitizer = inject(DomSanitizer);
  private fb = inject(FormBuilder);

  project = signal<AnalysisProjectDetailsDto | null>(null);
  pdfUrl = signal<SafeResourceUrl | null>(null);
  isLoading = signal(true);
  isUploading = signal(false);
  isSavingAnnotation = signal(false);

  annotationForm = this.fb.group({
    riskLevel: ['MEDIUM', [Validators.required]],
    selectedText: [''],
    recommendation: ['', [Validators.required]]
  });

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.loadProject(id);
    } else {
      this.router.navigate(['/dashboard']);
    }
  }

  loadProject(id: string) {
    this.isLoading.set(true);
    this.projectService.getDetails(id).subscribe({
      next: (data) => {
        this.project.set(data);
        
        if (data.document) {
          this.loadPdfBlob(id);
        } else {
          this.isLoading.set(false);
        }
      },
      error: (err) => {
        console.error('Erro ao carregar projeto', err);
        this.router.navigate(['/dashboard']);
      }
    });
  }

  loadPdfBlob(projectId: string) {
    this.projectService.downloadDocumentBlob(projectId).subscribe({
      next: (blob) => {
        const objectUrl = URL.createObjectURL(blob);
        this.pdfUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(objectUrl));
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Erro ao baixar PDF', err);
        this.isLoading.set(false);
      }
    });
  }

  onFileSelected(event: any) {
    const file: File = event.target.files[0];
    if (!file || !this.project()) return;

    const maxSizeInMB = 20;
    if (file.size > maxSizeInMB * 1024 * 1024) {
      alert(`O arquivo é muito grande. O limite máximo é ${maxSizeInMB}MB.`);
      return;
    }

    this.isUploading.set(true);
    const projectId = this.project()!.id;

    this.projectService.uploadDocument(projectId, file).subscribe({
      next: (docDto) => {
        this.project.update(p => p ? { ...p, document: docDto } : null);
        this.loadPdfBlob(projectId);
        this.isUploading.set(false);
      },
      error: (err) => {
        console.error('Erro completo do upload:', err);
        
        let errorMessage = 'Erro desconhecido ao enviar arquivo.';
        
        if (err.status === 413) {
          errorMessage = 'O arquivo é muito grande (Erro 413).';
        } else if (err.error && typeof err.error === 'string') {
          errorMessage = err.error;
        } else if (err.message) {
          errorMessage = err.message;
        }

        alert(errorMessage);
        this.isUploading.set(false);
      }
    });
  }

  onAddAnnotation() {
    if (this.annotationForm.invalid || !this.project()) return;

    this.isSavingAnnotation.set(true);
    const projectId = this.project()!.id;
    const formValues = this.annotationForm.getRawValue();

    this.projectService.createAnnotation(projectId, {
      riskLevel: formValues.riskLevel as 'LOW'|'MEDIUM'|'HIGH',
      recommendation: formValues.recommendation!,
      selectedText: formValues.selectedText || undefined
    }).subscribe({
      next: (newAnn) => {
        this.project.update(p => {
          if (!p) return null;
          return { ...p, annotations: [...p.annotations, newAnn] };
        });
        this.annotationForm.reset({ riskLevel: 'MEDIUM' });
        this.isSavingAnnotation.set(false);
      },
      error: (err) => {
        console.error('Erro ao salvar anotação', err);
        this.isSavingAnnotation.set(false);
      }
    });
  }

  deleteAnnotation(annId: string) {
    if (!confirm('Remover esta anotação?')) return;
    const projectId = this.project()!.id;

    this.projectService.deleteAnnotation(projectId, annId).subscribe({
      next: () => {
        this.project.update(p => {
          if (!p) return null;
          return { 
            ...p, 
            annotations: p.annotations.filter(a => a.id !== annId) 
          };
        });
      }
    });
  }

  downloadReport() {
    const projectId = this.project()!.id;
    this.projectService.downloadReportBlob(projectId).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Relatorio-${this.project()?.title}.pdf`;
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: (err) => alert('Erro ao gerar relatório.')
    });
  }
}