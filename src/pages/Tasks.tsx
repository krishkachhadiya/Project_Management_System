import React, { useEffect, useState, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { TableSkeleton } from '../components/SkeletonLoader';
import ConfirmationModal from '../components/ConfirmationModal';
import {
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  Filter,
  Download,
  Eye,
  Trash2,
  Calendar,
  Paperclip,
  MessageSquare,
  History,
  X,
  Send,
  UploadCloud,
  FileSpreadsheet
} from 'lucide-react';

interface Task {
  _id: string;
  title: string;
  description: string;
  project: { _id: string; name: string } | null;
  assignedTo: { _id: string; name: string; email: string; role: string } | null;
  status: 'Pending' | 'In Progress' | 'Completed' | 'Cancelled';
  priority: 'Low' | 'Medium' | 'High';
  dueDate: string | null;
  createdBy: { _id: string; name: string; email: string } | null;
  comments: Array<{ _id: string; text: string; user: string; userName: string; createdAt: string }>;
  activityLogs: Array<{ _id: string; action: string; user: string; userName: string; createdAt: string }>;
  attachments: Array<{ _id: string; name: string; url: string; size: number; uploadedAt: string }>;
  createdAt: string;
}

const Tasks: React.FC = () => {
  const { user: currentUser } = useAuth();
  const { success, error, info } = useToast();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter States
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [filterProject, setFilterProject] = useState('');
  const [filterAssignedTo, setFilterAssignedTo] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');

  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const limit = 8;

  // Modals / Drawers States
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [activeTask, setActiveProjectTask] = useState<Task | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  // Form Fields for Create
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [taskProject, setTaskProject] = useState('');
  const [taskAssignedTo, setTaskAssignedTo] = useState('');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [taskPriority, setTaskPriority] = useState<'Low' | 'Medium' | 'High'>('Medium');

  // Interactive Task Detail States (Comments, Attachments)
  const [commentText, setCommentText] = useState('');
  const [fileName, setFileName] = useState('');

  // Fetch Tasks with filters
  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true);
      const params: any = {
        page,
        limit,
        sortBy,
        sortOrder,
      };

      if (search) params.search = search;
      if (filterStatus) params.status = filterStatus;
      if (filterPriority) params.priority = filterPriority;
      if (filterProject) params.project = filterProject;
      if (filterAssignedTo) params.assignedTo = filterAssignedTo;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const res = await api.get('/tasks', { params });
      if (res.data?.success) {
        setTasks(res.data.data);
        setTotalPages(res.data.pagination.totalPages);
        setTotalCount(res.data.pagination.total);
      }
    } catch (err: any) {
      console.error('Failed loading tasks:', err);
      error('Could not load task records.');
    } finally {
      setLoading(false);
    }
  }, [
    page,
    search,
    filterStatus,
    filterPriority,
    filterProject,
    filterAssignedTo,
    startDate,
    endDate,
    sortBy,
    sortOrder,
    error,
  ]);

  // Fetch static lookups
  const fetchLookups = async () => {
    try {
      const projRes = await api.get('/projects');
      const usersRes = await api.get('/auth/users');
      if (projRes.data?.success) setProjects(projRes.data.data);
      if (usersRes.data?.success) setUsers(usersRes.data.users);
    } catch (err) {
      console.error('Failed loading dropdown lookups', err);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  useEffect(() => {
    fetchLookups();
  }, []);

  // Handle page resets on filter change
  useEffect(() => {
    setPage(1);
  }, [search, filterStatus, filterPriority, filterProject, filterAssignedTo, startDate, endDate]);

  // Submit new task
  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      error('Task title is required');
      return;
    }
    if (!taskProject) {
      error('Please select a target project board');
      return;
    }

    try {
      const res = await api.post('/tasks', {
        title,
        description,
        project: taskProject,
        assignedTo: taskAssignedTo || null,
        dueDate: taskDueDate || null,
        priority: taskPriority,
      });

      if (res.data?.success) {
        success(`Task "${title}" created successfully!`);
        setIsCreateOpen(false);
        // Reset fields
        setTitle('');
        setDescription('');
        setTaskProject('');
        setTaskAssignedTo('');
        setTaskDueDate('');
        setTaskPriority('Medium');
        fetchTasks();
      }
    } catch (err: any) {
      error(err.response?.data?.error || 'Failed to create task');
    }
  };

  // Inline Quick update status/priority on detailed active task
  const handleQuickUpdateTask = async (field: 'status' | 'priority' | 'assignedTo', value: any) => {
    if (!activeTask) return;
    try {
      const res = await api.put(`/tasks/${activeTask._id}`, { [field]: value });
      if (res.data?.success) {
        success(`Updated task ${field} successfully!`);
        // Refresh detail views
        const updatedTask = { ...activeTask, [field]: value };
        // Refetch detailed task to populate logs correctly
        const detailRes = await api.get(`/tasks/${activeTask._id}`);
        if (detailRes.data?.success) {
          setActiveProjectTask(detailRes.data.data);
        } else {
          setActiveProjectTask(updatedTask);
        }
        fetchTasks();
      }
    } catch (err: any) {
      error(err.response?.data?.error || `Failed to update task ${field}`);
    }
  };

  // Comments feed submission
  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTask || !commentText.trim()) return;

    try {
      const res = await api.post(`/tasks/${activeTask._id}/comments`, { text: commentText });
      if (res.data?.success) {
        success('Comment posted!');
        setCommentText('');
        // Reload details
        const detailRes = await api.get(`/tasks/${activeTask._id}`);
        if (detailRes.data?.success) {
          setActiveProjectTask(detailRes.data.data);
        }
        fetchTasks();
      }
    } catch (err: any) {
      error(err.response?.data?.error || 'Failed to submit comment');
    }
  };

  // Simulated File Attachment submission
  const handleAddAttachment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTask || !fileName.trim()) return;

    try {
      const res = await api.post(`/tasks/${activeTask._id}/attachments`, {
        name: fileName,
        url: `https://mockfiles.pms.com/${encodeURIComponent(fileName)}`,
        size: Math.floor(Math.random() * 5 * 1024 * 1024) + 1024 * 100, // random size up to 5MB
      });

      if (res.data?.success) {
        success(`Simulated uploading: "${fileName}"`);
        setFileName('');
        // Reload details
        const detailRes = await api.get(`/tasks/${activeTask._id}`);
        if (detailRes.data?.success) {
          setActiveProjectTask(detailRes.data.data);
        }
        fetchTasks();
      }
    } catch (err: any) {
      error(err.response?.data?.error || 'Attachment failure');
    }
  };

  // Delete Handlers
  const openDeleteModal = (task: Task) => {
    setActiveProjectTask(task);
    setIsDeleteOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!activeTask) return;
    try {
      const res = await api.delete(`/tasks/${activeTask._id}`);
      if (res.data?.success) {
        success('Task deleted successfully.');
        setIsDeleteOpen(false);
        setIsDetailOpen(false);
        fetchTasks();
      }
    } catch (err: any) {
      error(err.response?.data?.error || 'Failed to delete task');
    }
  };

  const openDetailDrawer = (task: Task) => {
    setActiveProjectTask(task);
    setIsDetailOpen(true);
  };

  // CSV Export Utility
  const handleExportCSV = () => {
    if (tasks.length === 0) {
      info('No records are available to compile.');
      return;
    }

    let csvContent = 'data:text/csv;charset=utf-8,';
    csvContent += 'Task ID,Title,Project,Assigned To,Status,Priority,Due Date,Created By\n';

    tasks.forEach((t) => {
      const id = t._id;
      const titleClean = t.title.replace(/"/g, '""');
      const projectClean = t.project?.name || '';
      const assigneeClean = t.assignedTo?.name || 'Unassigned';
      const statusClean = t.status;
      const priorityClean = t.priority;
      const dueClean = t.dueDate || 'N/A';
      const creatorClean = t.createdBy?.name || '';

      csvContent += `"${id}","${titleClean}","${projectClean}","${assigneeClean}","${statusClean}","${priorityClean}","${dueClean}","${creatorClean}"\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `tasks_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    success('Tasks exported to CSV successfully!');
  };

  const isTaskDeletable = (task: Task) => {
    if (currentUser?.role === 'Admin') return true;
    return task.createdBy?._id === currentUser?.id;
  };

  return (
    <div className="space-y-6">
      
      {/* Top action bar */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-800 dark:text-slate-100">
            Operational Tasks
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Administer, assign, query, and log operational deliverables across all active projects.
          </p>
        </div>
        
        <div className="flex gap-2 shrink-0">
          <button
            onClick={handleExportCSV}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold text-xs shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button
            onClick={() => setIsCreateOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-md shadow-indigo-600/20 active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4.5 h-4.5" />
            Create Task
          </button>
        </div>
      </div>

      {/* FILTER BOX BAR */}
      <div className="bg-white dark:bg-slate-800 p-5 rounded-3xl border border-slate-100 dark:border-slate-800/80 shadow-sm space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider border-b border-slate-100 dark:border-slate-750 pb-2">
          <Filter className="w-4 h-4 text-indigo-500" />
          Task Board Filters
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {/* Keyword Search */}
          <div className="space-y-1 sm:col-span-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Text Search</span>
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search title, details..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900/20 text-xs outline-none focus:border-indigo-500 transition-all text-slate-700 dark:text-slate-300"
              />
            </div>
          </div>

          {/* Project Filter */}
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Project Board</span>
            <select
              value={filterProject}
              onChange={(e) => setFilterProject(e.target.value)}
              className="w-full px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900/20 text-xs outline-none focus:border-indigo-500 transition-all text-slate-700 dark:text-slate-300"
            >
              <option value="">All Projects</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>{p.name}</option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Kanban Phase</span>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900/20 text-xs outline-none focus:border-indigo-500 transition-all text-slate-700 dark:text-slate-300"
            >
              <option value="">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          {/* Priority Filter */}
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Priority</span>
            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              className="w-full px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900/20 text-xs outline-none focus:border-indigo-500 transition-all text-slate-700 dark:text-slate-300"
            >
              <option value="">All Priorities</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          </div>

          {/* Assigned To Filter */}
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Assignee</span>
            <select
              value={filterAssignedTo}
              onChange={(e) => setFilterAssignedTo(e.target.value)}
              className="w-full px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900/20 text-xs outline-none focus:border-indigo-500 transition-all text-slate-700 dark:text-slate-300"
            >
              <option value="">All Assignees</option>
              <option value="unassigned">Unassigned</option>
              {users.map((u) => (
                <option key={u._id} value={u._id}>{u.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Date Ranges and Sorter */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-2 border-t border-slate-100 dark:border-slate-750/30">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Due Date Start</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-2 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900/20 text-xs outline-none text-slate-600 dark:text-slate-300"
            />
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Due Date End</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-2 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900/20 text-xs outline-none text-slate-600 dark:text-slate-300"
            />
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Sort Field</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full px-2 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900/20 text-xs outline-none text-slate-700 dark:text-slate-300"
            >
              <option value="createdAt">Date Created</option>
              <option value="dueDate">Due Date</option>
              <option value="title">Title Alphabetical</option>
              <option value="priority">Priority Weight</option>
            </select>
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Sort Order</span>
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="w-full px-2 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900/20 text-xs outline-none text-slate-700 dark:text-slate-300"
            >
              <option value="desc">Descending (Newest first)</option>
              <option value="asc">Ascending (Oldest first)</option>
            </select>
          </div>
        </div>
      </div>

      {/* TASKS TABLE GRID VIEW */}
      {loading ? (
        <TableSkeleton rows={5} cols={5} />
      ) : tasks.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 text-center py-16 px-6 rounded-3xl border border-slate-100 dark:border-slate-800/80 shadow-sm flex flex-col items-center max-w-lg mx-auto">
          <FileSpreadsheet className="w-12 h-12 text-indigo-400 dark:text-indigo-500 mb-4 animate-pulse" />
          <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-lg">No Tasks Found</h3>
          <p className="text-xs text-slate-400 mt-2 max-w-sm">
            No deliverables match your chosen query filters or role authorizations. Clear some parameters or create a brand new task.
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-800/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-700/60 bg-slate-50/50 dark:bg-slate-800/50 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  <th className="p-4 pl-6">Deliverable Title</th>
                  <th className="p-4">Project</th>
                  <th className="p-4">Priority</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Due Date</th>
                  <th className="p-4">Assignee</th>
                  <th className="p-4 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50 text-sm">
                {tasks.map((task) => {
                  const overdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'Completed' && task.status !== 'Cancelled';
                  return (
                    <tr
                      key={task._id}
                      className="hover:bg-slate-50/40 dark:hover:bg-slate-750/30 transition-colors"
                    >
                      <td className="p-4 pl-6 max-w-xs">
                        <p className="font-bold text-slate-800 dark:text-slate-200 line-clamp-1">{task.title}</p>
                        <p className="text-xs text-slate-400 mt-1 line-clamp-1 font-medium">{task.description || 'No description'}</p>
                      </td>
                      <td className="p-4 text-xs font-bold text-slate-600 dark:text-slate-300">
                        {task.project?.name || 'General'}
                      </td>
                      <td className="p-4">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                          task.priority === 'High'
                            ? 'bg-rose-50 text-rose-500 dark:bg-rose-950/20'
                            : task.priority === 'Medium'
                            ? 'bg-amber-50 text-amber-500 dark:bg-amber-950/20'
                            : 'bg-slate-50 text-slate-400'
                        }`}>
                          {task.priority}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${
                          task.status === 'Completed'
                            ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400'
                            : task.status === 'In Progress'
                            ? 'bg-blue-50 text-blue-600 dark:bg-blue-950/20 dark:text-blue-400'
                            : task.status === 'Cancelled'
                            ? 'bg-slate-100 text-slate-400'
                            : 'bg-amber-50 text-amber-500 dark:bg-amber-950/20'
                        }`}>
                          {task.status}
                        </span>
                      </td>
                      <td className="p-4 text-xs font-medium text-slate-500 dark:text-slate-400">
                        {task.dueDate ? (
                          <span className={`flex items-center gap-1 ${overdue ? 'text-rose-500 font-bold' : ''}`}>
                            <Calendar className="w-3.5 h-3.5 shrink-0" />
                            {task.dueDate}
                            {overdue && <span className="text-[9px] bg-rose-500 text-white px-1.5 rounded uppercase">Overdue</span>}
                          </span>
                        ) : (
                          'N/A'
                        )}
                      </td>
                      <td className="p-4 text-xs">
                        {task.assignedTo ? (
                          <div className="flex items-center gap-1.5">
                            <div className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center font-bold text-[8px] text-slate-600 dark:text-slate-200">
                              {task.assignedTo.name.split(' ').map((n) => n[0]).join('')}
                            </div>
                            <span className="font-semibold text-slate-700 dark:text-slate-300">
                              {task.assignedTo.name}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-xs italic">Unassigned</span>
                        )}
                      </td>
                      <td className="p-4 pr-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => openDetailDrawer(task)}
                            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 hover:text-indigo-600 transition-colors"
                            title="Inspect Task Deliverable"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {isTaskDeletable(task) && (
                            <button
                              onClick={() => openDeleteModal(task)}
                              className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/20 text-slate-400 hover:text-rose-500 transition-colors"
                              title="Delete Task"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination Actions */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <button
            onClick={() => setPage((p) => Math.max(p - 1, 1))}
            disabled={page === 1}
            className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 disabled:opacity-45 transition-colors flex items-center gap-1 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
            Task {tasks.length > 0 ? (page - 1) * limit + 1 : 0} - {Math.min(page * limit, totalCount)} of {totalCount} records
          </span>
          <button
            onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
            disabled={page === totalPages}
            className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 disabled:opacity-45 transition-colors flex items-center gap-1 cursor-pointer"
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* DETAILED ACTIVE TASK DRAWER (Bonus Features Comments, History logs, Attachments) */}
      {isDetailOpen && activeTask && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div
            className="absolute inset-0"
            onClick={() => setIsDetailOpen(false)}
          />
          <div className="relative w-full max-w-2xl bg-white dark:bg-slate-800 h-full shadow-2xl flex flex-col justify-between animate-slide-in-right overflow-hidden border-l border-slate-200 dark:border-slate-700">
            {/* Drawer Header */}
            <div className="p-5 border-b border-slate-100 dark:border-slate-700 flex justify-between items-start bg-slate-50/50 dark:bg-slate-800/80">
              <div className="space-y-1 max-w-[80%]">
                <span className="text-[9px] font-bold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-500 px-2 py-0.5 rounded uppercase tracking-wider">
                  {activeTask.project?.name || 'General Board'}
                </span>
                <h2 className="text-base font-black text-slate-800 dark:text-slate-100 truncate">
                  {activeTask.title}
                </h2>
              </div>
              <button
                onClick={() => setIsDetailOpen(false)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-200/50 text-slate-400 dark:text-slate-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer scrollable content */}
            <div className="flex-grow p-6 overflow-y-auto space-y-6">
              
              {/* Task Fields Info grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-2xl bg-slate-50/50 dark:bg-slate-900/10 border border-slate-100 dark:border-slate-700">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Status</p>
                  <select
                    value={activeTask.status}
                    onChange={(e) => handleQuickUpdateTask('status', e.target.value)}
                    className="px-2 py-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:border-indigo-500 outline-none text-slate-700 dark:text-slate-200"
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Priority</p>
                  <select
                    value={activeTask.priority}
                    onChange={(e) => handleQuickUpdateTask('priority', e.target.value)}
                    className="px-2 py-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:border-indigo-500 outline-none text-slate-700 dark:text-slate-200"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Due Date</p>
                  <p className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1 mt-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {activeTask.dueDate || 'No Limit'}
                  </p>
                </div>

                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Allocated Assignee</p>
                  {currentUser?.role === 'Admin' ? (
                    <select
                      value={activeTask.assignedTo?._id || ''}
                      onChange={(e) => handleQuickUpdateTask('assignedTo', e.target.value || null)}
                      className="px-2 py-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:border-indigo-500 outline-none text-slate-700 dark:text-slate-200"
                    >
                      <option value="">Unassigned</option>
                      {users.map((u) => (
                        <option key={u._id} value={u._id}>{u.name}</option>
                      ))}
                    </select>
                  ) : (
                    <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mt-1">
                      {activeTask.assignedTo?.name || 'Unassigned'}
                    </p>
                  )}
                </div>
              </div>

              {/* Description summary */}
              <div className="space-y-1.5">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Deliverable Description</h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50/30 dark:bg-slate-900/5 p-4 rounded-xl border border-slate-100 dark:border-slate-750">
                  {activeTask.description || 'No detailed descriptions provided.'}
                </p>
              </div>

              {/* FILE ATTACHMENTS (Bonus Feature) */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <Paperclip className="w-4 h-4 text-indigo-500" />
                  Documents & Assets ({activeTask.attachments?.length || 0})
                </h4>

                <div className="space-y-2">
                  {activeTask.attachments?.length === 0 ? (
                    <p className="text-[11px] text-slate-400 italic">No project collateral uploaded yet.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {activeTask.attachments.map((file) => (
                        <div key={file._id} className="p-2.5 rounded-xl border border-slate-100 dark:border-slate-700 flex items-center justify-between gap-3 text-xs bg-slate-50/30">
                          <div className="overflow-hidden">
                            <p className="font-bold truncate text-slate-700 dark:text-slate-300" title={file.name}>{file.name}</p>
                            <p className="text-[10px] text-slate-400 mt-0.5">{(file.size / 1024).toFixed(0)} KB</p>
                          </div>
                          <a
                            href={file.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1 rounded bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 font-bold text-[10px] uppercase hover:underline"
                          >
                            Open
                          </a>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Add File simulated Form */}
                  <form onSubmit={handleAddAttachment} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Simulate uploading a file (e.g. DesignSpec.pdf)..."
                      value={fileName}
                      onChange={(e) => setFileName(e.target.value)}
                      className="flex-grow px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900/30 text-xs outline-none focus:border-indigo-500 text-slate-700 dark:text-slate-300"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <UploadCloud className="w-3.5 h-3.5" />
                      Upload
                    </button>
                  </form>
                </div>
              </div>

              {/* COMMENTS CONVERSATION (Bonus Feature) */}
              <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-750">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-indigo-500" />
                  Collaborator Comments ({activeTask.comments?.length || 0})
                </h4>

                <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                  {activeTask.comments?.length === 0 ? (
                    <p className="text-[11px] text-slate-400 italic">No developer comments written. Start the thread below.</p>
                  ) : (
                    activeTask.comments.map((com) => (
                      <div key={com._id} className="p-3 bg-slate-50 dark:bg-slate-900/40 rounded-2xl border border-slate-100 dark:border-slate-750 text-xs space-y-1 animate-fade-in">
                        <div className="flex justify-between items-center text-[10px] font-bold text-slate-400">
                          <span className="text-indigo-600 dark:text-indigo-400">{com.userName}</span>
                          <span className="font-mono">{new Date(com.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <p className="text-slate-700 dark:text-slate-200">{com.text}</p>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={handleAddComment} className="flex gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Write collaborative updates..."
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    className="flex-grow px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900/30 text-xs outline-none focus:border-indigo-500 text-slate-700 dark:text-slate-300"
                  />
                  <button
                    type="submit"
                    className="p-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer shadow"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>

              {/* TIMELINE ACTIVITY LOGS (Bonus Feature) */}
              <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-750">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <History className="w-4 h-4 text-indigo-500" />
                  Audit Trail & History logs
                </h4>

                <div className="space-y-2 border-l border-slate-200 dark:border-slate-700 pl-4 py-1 ml-2 max-h-40 overflow-y-auto">
                  {activeTask.activityLogs?.map((log) => (
                    <div key={log._id} className="relative text-[11px] text-slate-500 dark:text-slate-400 space-y-0.5 pb-2 animate-fade-in">
                      {/* Timeline dot */}
                      <span className="absolute -left-[21.5px] top-1.5 h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-600 border-2 border-white dark:border-slate-800" />
                      <p className="font-semibold text-slate-700 dark:text-slate-300">
                        {log.action}
                      </p>
                      <p className="text-[9px] text-slate-400">
                        By {log.userName} • {new Date(log.createdAt).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* Drawer Footer actions */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-100 dark:border-slate-700 flex justify-between items-center">
              <p className="text-[10px] text-slate-400">
                Created by {activeTask.createdBy?.name || 'Administrator'}
              </p>
              <button
                onClick={() => setIsDetailOpen(false)}
                className="px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-300 text-xs font-bold rounded-xl cursor-pointer"
              >
                Close Drawer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE TASK MODAL */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-xl border border-slate-200 dark:border-slate-700 max-w-lg w-full overflow-hidden animate-zoom-in">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
              <h2 className="text-base font-extrabold text-slate-800 dark:text-slate-100">Create Deliverable Task</h2>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTask}>
              <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
                
                {/* Title */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-slate-500 tracking-wider">Task Title *</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Establish express router security schema"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900/40 text-sm outline-none focus:border-indigo-500 transition-all text-slate-700 dark:text-slate-200"
                  />
                </div>

                {/* Description */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-slate-500 tracking-wider">Detailed Specs</label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Provide developer directions, guidelines, and references..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900/40 text-sm outline-none focus:border-indigo-500 transition-all text-slate-700 dark:text-slate-200"
                  />
                </div>

                {/* Target Project Dropdown */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-slate-500 tracking-wider">Target Project board *</label>
                  <select
                    required
                    value={taskProject}
                    onChange={(e) => setTaskProject(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900/40 text-sm outline-none focus:border-indigo-500 text-slate-700 dark:text-slate-200"
                  >
                    <option value="">-- Choose Project Workspace --</option>
                    {projects.map((p) => (
                      <option key={p._id} value={p._id}>{p.name}</option>
                    ))}
                  </select>
                </div>

                {/* Assigned User and Priority Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase text-slate-500 tracking-wider">
                      Assign Deliverable
                    </label>
                    {currentUser?.role === 'Admin' ? (
                      <select
                        value={taskAssignedTo}
                        onChange={(e) => setTaskAssignedTo(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900/40 text-sm outline-none focus:border-indigo-500 text-slate-700 dark:text-slate-200"
                      >
                        <option value="">Unassigned</option>
                        {users.map((u) => (
                          <option key={u._id} value={u._id}>{u.name} ({u.role})</option>
                        ))}
                      </select>
                    ) : (
                      <select
                        value={taskAssignedTo}
                        onChange={(e) => setTaskAssignedTo(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900/40 text-sm outline-none focus:border-indigo-500 text-slate-700 dark:text-slate-200"
                      >
                        <option value="">Unassigned</option>
                        <option value={currentUser?.id}>Assign to myself ({currentUser?.name})</option>
                      </select>
                    )}
                    <p className="text-[10px] text-slate-400 mt-1">
                      * Members are only authorized to assign deliverables to themselves or leave them unassigned.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase text-slate-500 tracking-wider">Priority Weight</label>
                    <select
                      value={taskPriority}
                      onChange={(e) => setTaskPriority(e.target.value as any)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900/40 text-sm outline-none focus:border-indigo-500 text-slate-700 dark:text-slate-200"
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                    </select>
                  </div>

                </div>

                {/* Due Date */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-slate-500 tracking-wider">Completion Milestone (Due Date)</label>
                  <input
                    type="date"
                    value={taskDueDate}
                    onChange={(e) => setTaskDueDate(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900/40 text-sm outline-none focus:border-indigo-500 text-slate-700 dark:text-slate-200"
                  />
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
                  Assemble Task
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
        title="Delete Deliverable Task?"
        message={`WARNING: You are about to delete the task deliverable "${activeTask?.title}". All activity logs and collaborator discussion boards linked to this card will be wiped instantly.`}
        confirmText="Confirm Deletion"
        cancelText="Cancel"
        isDanger={true}
      />

    </div>
  );
};

export default Tasks;
