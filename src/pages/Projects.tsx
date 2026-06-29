import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { TableSkeleton } from '../components/SkeletonLoader';
import ConfirmationModal from '../components/ConfirmationModal';
import {
  FolderPlus,
  Search,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Trash2,
  Users,
  X,
  FileText
} from 'lucide-react';

interface Project {
  id: string;
  name: string;
  description: string;
  createdBy: { id: string; name: string; email: string; role: string } | null;
  members: Array<{ id: string; name: string; email: string; role: string }>;
  createdAt: string;
}

interface UserListItem {
  id: string;
  name: string;
  email: string;
  role: string;
}

const Projects: React.FC = () => {
  const { user: currentUser } = useAuth();
  const { success, error } = useToast();

  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<UserListItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Search, Pagination States
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // Modals States
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [activeProject, setActiveProject] = useState<Project | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);

  // Fetch Projects and Users list
  const fetchProjectsAndUsers = async () => {
    try {
      setLoading(true);
      const projRes = await api.get('/projects');
      const userRes = await api.get('/auth/users');
      
      if (projRes.data?.success) {
        setProjects(projRes.data.data);
      }
      if (userRes.data?.success) {
        setUsers(userRes.data.users);
      }
    } catch (err: any) {
      console.error('Error fetching data:', err);
      error('Failed to load project details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjectsAndUsers();
  }, []);

  // Handle open modals
  const openCreateModal = () => {
    setName('');
    setDescription('');
    // Pre-select current user as member
    setSelectedMembers(currentUser ? [currentUser.id] : []);
    setIsCreateOpen(true);
  };

  const openEditModal = (project: Project) => {
    setActiveProject(project);
    setName(project.name);
    setDescription(project.description);
    setSelectedMembers(project.members.map((m) => m.id));
    setIsEditOpen(true);
  };

  const openDeleteModal = (project: Project) => {
    setActiveProject(project);
    setIsDeleteOpen(true);
  };

  // Submit Handlers
  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      error('Project name is required');
      return;
    }

    try {
      const res = await api.post('/projects', {
        name,
        description,
        members: selectedMembers,
      });

      if (res.data?.success) {
        success(`Project "${name}" successfully created!`);
        setIsCreateOpen(false);
        fetchProjectsAndUsers();
      }
    } catch (err: any) {
      error(err.response?.data?.error || 'Failed to create project');
    }
  };

  const handleEditProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject) return;
    if (!name.trim()) {
      error('Project name is required');
      return;
    }

    try {
      const res = await api.put(`/projects/${activeProject.id}`, {
        name,
        description,
        members: selectedMembers,
      });

      if (res.data?.success) {
        success(`Project "${name}" updated successfully!`);
        setIsEditOpen(false);
        fetchProjectsAndUsers();
      }
    } catch (err: any) {
      error(err.response?.data?.error || 'Failed to update project');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!activeProject) return;

    try {
      const res = await api.delete(`/projects/${activeProject.id}`);
      if (res.data?.success) {
        success(`Project "${activeProject.name}" and its associated tasks deleted successfully.`);
        setIsDeleteOpen(false);
        fetchProjectsAndUsers();
      }
    } catch (err: any) {
      error(err.response?.data?.error || 'Failed to delete project');
    }
  };

  const handleToggleMember = (userId: string) => {
    setSelectedMembers((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  // Filter and Paginate Projects locally
  const filteredProjects = projects.filter((p) =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredProjects.length / itemsPerPage) || 1;
  const paginatedProjects = filteredProjects.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const isProjectDeletable = (project: Project) => {
    if (currentUser?.role === 'Admin') return true;
    return project.createdBy?.id === currentUser?.id;
  };

  const isProjectEditable = (project: Project) => {
    if (currentUser?.role === 'Admin') return true;
    return project.createdBy?.id === currentUser?.id;
  };

  return (
    <div className="space-y-6">
      
      {/* Top action bar */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-800 dark:text-slate-100">
            Collaborative Projects
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Create work divisions, align stakeholders, and organize target milestones.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-md shadow-indigo-600/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0"
        >
          <FolderPlus className="w-4.5 h-4.5" />
          Create Project
        </button>
      </div>

      {/* Search and Stats bar */}
      <div className="flex flex-col sm:flex-row items-center gap-4 bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-100 dark:border-slate-800/80 shadow-sm">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search projects by name, descriptions..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/40 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none text-sm transition-all"
          />
        </div>
        <div className="text-xs font-bold text-slate-400 dark:text-slate-500 tracking-wider uppercase sm:ml-auto">
          Showing {filteredProjects.length} of {projects.length} Workspace Boards
        </div>
      </div>

      {/* Main Grid View */}
      {loading ? (
        <TableSkeleton rows={3} cols={3} />
      ) : paginatedProjects.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 text-center py-16 px-6 rounded-3xl border border-slate-100 dark:border-slate-800/80 shadow-sm flex flex-col items-center max-w-lg mx-auto">
          <FileText className="w-12 h-12 text-indigo-400 dark:text-indigo-500 mb-4 animate-bounce" />
          <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-lg">No Projects Found</h3>
          <p className="text-xs text-slate-400 mt-2 max-w-sm">
            We couldn't find any projects matching your parameters or role permissions. Try refining your search or create a new board to get started.
          </p>
          <button
            onClick={openCreateModal}
            className="mt-6 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold shadow-md shadow-indigo-600/20 cursor-pointer"
          >
            Create New Project
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {paginatedProjects.map((project) => (
            <div
              key={project.id}
              className="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-100 dark:border-slate-800/80 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-[10px] font-bold text-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 px-2.5 py-1 rounded-lg uppercase tracking-wider">
                    {project.members.length} {project.members.length === 1 ? 'Collaborator' : 'Collaborators'}
                  </span>
                  <div className="flex items-center gap-1">
                    {isProjectEditable(project) && (
                      <button
                        onClick={() => openEditModal(project)}
                        className="p-1.5 rounded-lg border border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-500 hover:text-indigo-600 transition-colors"
                        title="Edit Project"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {isProjectDeletable(project) ? (
                      <button
                        onClick={() => openDeleteModal(project)}
                        className="p-1.5 rounded-lg border border-slate-100 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-slate-500 hover:text-rose-500 transition-colors"
                        title="Delete Project"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <span className="p-1.5 text-slate-300 dark:text-slate-600" title="Unauthorized to delete">
                        <Trash2 className="w-3.5 h-3.5 opacity-40" />
                      </span>
                    )}
                  </div>
                </div>

                <h3 className="font-extrabold text-base text-slate-800 dark:text-slate-100 line-clamp-1">
                  {project.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 line-clamp-3 leading-relaxed">
                  {project.description || 'No description has been formulated for this workspace.'}
                </p>
              </div>

              {/* Members lists & Creator */}
              <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-700/60">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                    Workspace Members
                  </span>
                  <span className="text-[9px] font-semibold text-slate-400">
                    Leader: {project.createdBy?.name || 'Admin'}
                  </span>
                </div>
                
                <div className="flex -space-x-2 overflow-hidden">
                  {project.members.slice(0, 5).map((member) => (
                    <div
                      key={member.id}
                      className="inline-block h-7 w-7 rounded-full bg-indigo-100 dark:bg-slate-700 border-2 border-white dark:border-slate-800 flex items-center justify-center font-bold text-[9px] text-slate-700 dark:text-slate-200"
                      title={`${member.name} (${member.role})`}
                    >
                      {member.name.split(' ').map((n) => n[0]).join('')}
                    </div>
                  ))}
                  {project.members.length > 5 && (
                    <div className="inline-block h-7 w-7 rounded-full bg-slate-100 dark:bg-slate-600 border-2 border-white dark:border-slate-800 flex items-center justify-center font-bold text-[9px] text-slate-500 dark:text-slate-300">
                      +{project.members.length - 5}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination Actions */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-4">
          <button
            onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
            disabled={currentPage === 1}
            className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 disabled:opacity-45 transition-colors flex items-center gap-1 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
            Page {currentPage} of {totalPages}
          </span>
          <button
            onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
            disabled={currentPage === totalPages}
            className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 disabled:opacity-45 transition-colors flex items-center gap-1 cursor-pointer"
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* CREATE MODAL */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-xl border border-slate-200 dark:border-slate-700 max-w-lg w-full overflow-hidden animate-zoom-in">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
              <h2 className="text-base font-extrabold text-slate-800 dark:text-slate-100">Create New Project</h2>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateProject}>
              <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-slate-500 tracking-wider">Project Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Apollo Cloud Migration"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900/40 text-sm outline-none focus:border-indigo-500 transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-slate-500 tracking-wider">Description</label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Brief summaries, objectives, and deliverables..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900/40 text-sm outline-none focus:border-indigo-500 transition-all"
                  />
                </div>

                {/* Team Assign checklist */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-slate-500 tracking-wider flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-indigo-500" />
                    Assign Collaborative Members
                  </label>
                  <p className="text-[10px] text-slate-400 mb-2">
                    Checkbox collaborators that have authorization to interact with and append task lists in this workspace.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 border border-slate-100 dark:border-slate-700 dark:bg-slate-900/20 p-3.5 rounded-2xl max-h-40 overflow-y-auto">
                    {users.map((u) => (
                      <label
                        key={u.id}
                        className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 text-xs text-slate-700 dark:text-slate-300 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedMembers.includes(u.id)}
                          onChange={() => handleToggleMember(u.id)}
                          className="rounded border-slate-300 dark:border-slate-600 text-indigo-600 focus:ring-indigo-500"
                        />
                        <div className="overflow-hidden">
                          <p className="font-bold truncate">{u.name}</p>
                          <p className="text-[10px] text-slate-400 font-mono truncate">{u.role} • {u.email}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-100 dark:border-slate-700 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-600/20"
                >
                  Create Board
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {isEditOpen && activeProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-xl border border-slate-200 dark:border-slate-700 max-w-lg w-full overflow-hidden animate-zoom-in">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
              <h2 className="text-base font-extrabold text-slate-800 dark:text-slate-100">Edit Project board</h2>
              <button
                onClick={() => setIsEditOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditProject}>
              <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-slate-500 tracking-wider">Project Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Apollo Cloud Migration"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900/40 text-sm outline-none focus:border-indigo-500 transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-slate-500 tracking-wider">Description</label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Brief summaries, objectives, and deliverables..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900/40 text-sm outline-none focus:border-indigo-500 transition-all"
                  />
                </div>

                {/* Team Assign checklist */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-slate-500 tracking-wider flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-indigo-500" />
                    Assign Collaborative Members
                  </label>
                  <p className="text-[10px] text-slate-400 mb-2">
                    Checkbox collaborators that have authorization to interact with and append task lists in this workspace.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 border border-slate-100 dark:border-slate-700 dark:bg-slate-900/20 p-3.5 rounded-2xl max-h-40 overflow-y-auto">
                    {users.map((u) => (
                      <label
                        key={u.id}
                        className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 text-xs text-slate-700 dark:text-slate-300 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedMembers.includes(u.id)}
                          onChange={() => handleToggleMember(u.id)}
                          className="rounded border-slate-300 dark:border-slate-600 text-indigo-600 focus:ring-indigo-500"
                        />
                        <div className="overflow-hidden">
                          <p className="font-bold truncate">{u.name}</p>
                          <p className="text-[10px] text-slate-400 font-mono truncate">{u.role} • {u.email}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-100 dark:border-slate-700 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-600/20"
                >
                  Save Modifications
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIRM DELETE MODAL */}
      <ConfirmationModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        title="Delete Workspace Board?"
        message={`WARNING: You are about to permanently delete the project "${activeProject?.name}". Doing this will immediately and cascade-delete ALL corresponding tasks, activity logs, file attachments, and comment boards. This action is destructive and irreversible.`}
        confirmText="Yes, Cascade Delete"
        cancelText="Keep Board"
        isDanger={true}
      />
    </div>
  );
};

export default Projects;
