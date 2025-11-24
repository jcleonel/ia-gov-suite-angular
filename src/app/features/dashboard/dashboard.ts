import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ProjectService, AnalysisProjectDto } from '../../core/services/project';
import { Auth } from '../../core/auth/auth';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DatePipe],
  templateUrl: 'dashboard.html'
})
export class DashboardComponent implements OnInit {
  private projectService = inject(ProjectService);
  private fb = inject(FormBuilder);
  private router = inject(Router);
  public authService = inject(Auth);

  projects = signal<AnalysisProjectDto[]>([]);
  isLoading = signal(true);
  showCreateModal = signal(false);
  isCreating = signal(false);

  createForm = this.fb.group({
    title: ['', [Validators.required]],
    clientName: ['']
  });

  ngOnInit() {
    this.loadProjects();
  }

  loadProjects() {
    this.isLoading.set(true);
    this.projectService.list().subscribe({
      next: (data) => {
        this.projects.set(data);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Erro ao carregar projetos', err);
        this.isLoading.set(false);
      }
    });
  }

  openCreateModal() {
    this.showCreateModal.set(true);
  }

  closeCreateModal() {
    this.showCreateModal.set(false);
    this.createForm.reset();
  }

  onCreateSubmit() {
    if (this.createForm.invalid) return;

    this.isCreating.set(true);
    const { title, clientName } = this.createForm.getRawValue();

    this.projectService.create({ 
      title: title!, 
      clientName: clientName || '' 
    }).subscribe({
      next: (newProject) => {
        this.projects.update(list => [newProject, ...list]);
        this.isCreating.set(false);
        this.closeCreateModal();
      },
      error: (err) => {
        console.error('Erro ao criar projeto', err);
        this.isCreating.set(false);
      }
    });
  }

  deleteProject(id: string, event: Event) {
    event.stopPropagation();
    if (!confirm('Tem certeza que deseja excluir esta análise?')) return;

    this.projectService.delete(id).subscribe({
      next: () => {
        this.projects.update(list => list.filter(p => p.id !== id));
      },
      error: (err) => console.error('Erro ao deletar', err)
    });
  }

  openProject(id: string) {
    this.router.navigate(['/projects', id]);
  }

  logout() {
    this.authService.logout();
  }
}