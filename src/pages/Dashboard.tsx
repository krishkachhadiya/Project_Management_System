import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { DashboardSkeleton } from '../components/SkeletonLoader';
import {
  FolderKanban,
  CheckSquare,
  Clock,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  ArrowRight,
  Plus
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface DashboardMetrics {
  totalProjects: number;
  totalTasks: number;
  tasksByStatus: {
    Pending: number;
    'In Progress': number;
    Completed: number;
    Cancelled: number;
  };
  overdueTasks: number;
  tasksPerProject: Array<{
    _id: string;
    projectName: string;
    taskCount: number;
  }>;
  recentTasks: Array<any>;
  recentProjects: Array<any>;
  membersCount: number;
}

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const { error } = useToast();
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        setLoading(true);
        const res = await api.get('/dashboard/overview');
        if (res.data && res.data.success) {
          setMetrics(res.data.data);
        }
      } catch (err: any) {
        console.error('Failed to load metrics:', err);
        error('Could not load dashboard statistics.');
      } finally {
        setLoading(false);
      }
    };
    fetchMetrics();
  }, [error]);

  if (loading || !metrics) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="h-6 w-48 bg-slate-200 dark:bg-slate-700 rounded-lg animate-pulse" />
            <div className="h-4 w-64 bg-slate-100 dark:bg-slate-800 rounded-lg mt-2 animate-pulse" />
          </div>
        </div>
        <DashboardSkeleton />
      </div>
    );
  }

  // Pure SVG Pie/Donut Chart computations
  const statusCounts = metrics.tasksByStatus;
  const totalStatusTasks = Object.values(statusCounts).reduce((a, b) => a + b, 0);

  const getStatusPercentage = (status: keyof typeof statusCounts) => {
    if (totalStatusTasks === 0) return 0;
    return Math.round((statusCounts[status] / totalStatusTasks) * 100);
  };

  // Pie chart calculation helper
  let cumulativeAngle = 0;
  const colors = {
    Pending: '#fbbf24', // Amber 400
    'In Progress': '#60a5fa', // Blue 400
    Completed: '#34d399', // Emerald 400
    Cancelled: '#f87171' // Rose 400
  };

  const donutSlices = Object.entries(statusCounts).map(([status, count]) => {
    const percentage = totalStatusTasks === 0 ? 0 : count / totalStatusTasks;
    const angle = percentage * 360;
    const startAngle = cumulativeAngle;
    cumulativeAngle += angle;
    return {
      status,
      count,
      percentage: Math.round(percentage * 100),
      startAngle,
      angle,
      color: colors[status as keyof typeof colors]
    };
  });

  return (
    <div className="space-y-6">
      
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between p-6 rounded-3xl bg-gradient-to-r from-indigo-900 to-indigo-800 text-white shadow-xl shadow-indigo-950/20 relative overflow-hidden">
        {/* Subtle background graphics */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full translate-x-20 -translate-y-20 pointer-events-none" />
        <div className="absolute -bottom-10 left-1/3 w-36 h-36 bg-white/5 rounded-full pointer-events-none" />

        <div className="space-y-1 z-10">
          <h2 className="text-xl md:text-2xl font-black tracking-tight">
            Hi, {user?.name.split(' ')[0]}! Ready to make things happen?
          </h2>
          <p className="text-xs text-indigo-200/90 max-w-lg">
            Welcome back to your workspace. Here is the operational performance summary of your active projects and collaborative tasks.
          </p>
        </div>
        <div className="mt-4 md:mt-0 flex gap-2.5 z-10 shrink-0">
          <button
            onClick={() => navigate('/projects')}
            className="px-4 py-2.5 rounded-xl bg-indigo-500/25 border border-indigo-400/20 text-white font-semibold text-xs hover:bg-indigo-500/40 transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <FolderKanban className="w-4 h-4" />
            Projects
          </button>
          <button
            onClick={() => navigate('/tasks')}
            className="px-4 py-2.5 rounded-xl bg-white text-indigo-900 font-extrabold text-xs shadow-lg shadow-indigo-950/25 hover:bg-slate-50 transition-transform active:scale-[0.98] flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4.5 h-4.5 text-indigo-700" />
            Add Task
          </button>
        </div>
      </div>

      {/* METRIC CARDS GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
        
        {/* Total Projects */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800/80 flex flex-col justify-between hover:shadow-md transition-shadow group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              Total Projects
            </span>
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 group-hover:scale-110 transition-transform">
              <FolderKanban className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">
              {metrics.totalProjects}
            </h3>
            <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
              Active workspaces
            </p>
          </div>
        </div>

        {/* Total Tasks */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800/80 flex flex-col justify-between hover:shadow-md transition-shadow group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              Total Tasks
            </span>
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 group-hover:scale-110 transition-transform">
              <CheckSquare className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">
              {metrics.totalTasks}
            </h3>
            <p className="text-[10px] text-slate-400 mt-1">
              Items allocated across project boards
            </p>
          </div>
        </div>

        {/* Pending Tasks */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800/80 flex flex-col justify-between hover:shadow-md transition-shadow group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              Pending / Progress
            </span>
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-500 dark:text-amber-400 group-hover:scale-110 transition-transform">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">
              {metrics.tasksByStatus.Pending + metrics.tasksByStatus['In Progress']}
            </h3>
            <p className="text-[10px] text-slate-400 mt-1">
              {metrics.tasksByStatus['In Progress']} currently in development
            </p>
          </div>
        </div>

        {/* Completed Tasks */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800/80 flex flex-col justify-between hover:shadow-md transition-shadow group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              Completed Tasks
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-500 dark:text-emerald-400 group-hover:scale-110 transition-transform">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">
              {metrics.tasksByStatus.Completed}
            </h3>
            <p className="text-[10px] text-slate-400 mt-1">
              {metrics.totalTasks > 0 ? getStatusPercentage('Completed') : 0}% success closure rate
            </p>
          </div>
        </div>

        {/* Overdue Tasks */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800/80 flex flex-col justify-between hover:shadow-md transition-shadow group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              Overdue Tasks
            </span>
            <div className={`p-2 rounded-xl group-hover:scale-110 transition-transform ${
              metrics.overdueTasks > 0
                ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-500 dark:text-rose-400'
                : 'bg-slate-50 dark:bg-slate-900 text-slate-400'
            }`}>
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className={`text-2xl font-extrabold ${metrics.overdueTasks > 0 ? 'text-rose-500 dark:text-rose-400' : 'text-slate-800 dark:text-slate-100'}`}>
              {metrics.overdueTasks}
            </h3>
            <p className="text-[10px] text-slate-400 mt-1">
              Passed estimated completion date
            </p>
          </div>
        </div>

      </div>

      {/* GRAPHICAL CHARTS SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Chart 1: Tasks by Status - SVG Donut */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-slate-850 lg:col-span-5 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wider">
              Tasks by Status
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Real-time load division across Kanban phases
            </p>
          </div>

          {/* SVG Pie Representation */}
          <div className="my-6 flex flex-col sm:flex-row items-center justify-around gap-6">
            {totalStatusTasks === 0 ? (
              <div className="h-32 flex items-center justify-center text-xs text-slate-400">
                No active tasks to visualize
              </div>
            ) : (
              <div className="relative w-36 h-36 shrink-0">
                <svg viewBox="0 0 100 100" className="w-full h-full rotate-[-90deg]">
                  {donutSlices.map((slice, i) => {
                    if (slice.angle === 0) return null;
                    // Calculate stroke-dasharray and stroke-dashoffset for the circle
                    const radius = 35;
                    const circumference = 2 * Math.PI * radius;
                    const strokeDashArray = `${(slice.angle / 360) * circumference} ${circumference}`;
                    // The offset begins where the previous left off
                    const offsetPercentage = slice.startAngle / 360;
                    const strokeDashOffset = -offsetPercentage * circumference;

                    return (
                      <circle
                        key={i}
                        cx="50"
                        cy="50"
                        r={radius}
                        fill="transparent"
                        stroke={slice.color}
                        strokeWidth="15"
                        strokeDasharray={strokeDashArray}
                        strokeDashoffset={strokeDashOffset}
                        className="transition-all duration-500 hover:stroke-[18] cursor-pointer"
                      >
                        <title>{`${slice.status}: ${slice.count}`}</title>
                      </circle>
                    );
                  })}
                  {/* Innermost circle for donut cutout */}
                  <circle cx="50" cy="50" r="24" fill="white" className="dark:fill-slate-800" />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest text-[9px]">
                    Tasks
                  </span>
                  <span className="text-xl font-black text-slate-800 dark:text-slate-100">
                    {totalStatusTasks}
                  </span>
                </div>
              </div>
            )}

            {/* Legends */}
            <div className="space-y-2 shrink-0">
              {Object.entries(statusCounts).map(([status, count]) => (
                <div key={status} className="flex items-center gap-2.5">
                  <div
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: colors[status as keyof typeof colors] }}
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      {status}
                    </span>
                    <span className="text-[10px] text-slate-400 ml-1.5 font-medium">
                      ({count} • {getStatusPercentage(status as keyof typeof statusCounts)}%)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Chart 2: Tasks Per Project - Beautiful Bar Indicators */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-slate-850 lg:col-span-7 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wider">
              Workspace Workload
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Active task volumes allocated per project board
            </p>
          </div>

          <div className="my-5 space-y-4">
            {metrics.tasksPerProject.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">
                Create a project to populate metrics charts.
              </p>
            ) : (
              metrics.tasksPerProject.map((item) => {
                const maxCount = Math.max(...metrics.tasksPerProject.map((t) => t.taskCount), 1);
                const widthPercent = (item.taskCount / maxCount) * 100;
                return (
                  <div key={item._id} className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-slate-700 dark:text-slate-300 truncate max-w-[200px] sm:max-w-sm">
                        {item.projectName}
                      </span>
                      <span className="text-indigo-600 dark:text-indigo-400 font-extrabold tracking-wide shrink-0">
                        {item.taskCount} {item.taskCount === 1 ? 'task' : 'tasks'}
                      </span>
                    </div>
                    <div className="w-full h-3 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-indigo-600 dark:from-indigo-400 dark:to-indigo-500 transition-all duration-500"
                        style={{ width: `${Math.max(widthPercent, 4)}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>

      {/* RECENT ACTIVITY & STREAM LISTS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Stream 1: Recent Projects */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wider">
                Recent Projects
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                New collaborative workspaces initiated
              </p>
            </div>
            <button
              onClick={() => navigate('/projects')}
              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
            >
              See all
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-700/50">
            {metrics.recentProjects.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No projects registered yet.</p>
            ) : (
              metrics.recentProjects.map((p) => (
                <div key={p.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                      <Link to={`/projects`} className="hover:underline">
                        {p.name}
                      </Link>
                    </p>
                    <p className="text-xs text-slate-400 mt-1 truncate">
                      {p.description || 'No description provided'}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      Created by {p.createdBy?.name || 'Admin'}
                    </p>
                    <p className="text-[9px] text-slate-400 mt-1 font-mono">
                      {new Date(p.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Stream 2: Recent Tasks */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wider">
                Recent Tasks
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Latest updates and item creations
              </p>
            </div>
            <button
              onClick={() => navigate('/tasks')}
              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
            >
              See all
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-700/50">
            {metrics.recentTasks.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No tasks assigned yet.</p>
            ) : (
              metrics.recentTasks.map((t) => (
                <div key={t.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate">
                      {t.title}
                    </p>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="text-[9px] font-bold text-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 px-1.5 py-0.5 rounded">
                        {t.project?.name || 'General'}
                      </span>
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                        t.priority === 'High'
                          ? 'bg-rose-50 text-rose-500 dark:bg-rose-950/40'
                          : t.priority === 'Medium'
                          ? 'bg-amber-50 text-amber-500 dark:bg-amber-950/40'
                          : 'bg-slate-50 text-slate-500 dark:bg-slate-700'
                      }`}>
                        {t.priority} Priority
                      </span>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-block ${
                      t.status === 'Completed'
                        ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400'
                        : t.status === 'In Progress'
                        ? 'bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400'
                        : t.status === 'Cancelled'
                        ? 'bg-slate-100 text-slate-500'
                        : 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400'
                    }`}>
                      {t.status}
                    </span>
                    <p className="text-[9px] text-slate-400 mt-1.5">
                      Assignee: {t.assignedTo?.name || 'Unassigned'}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

    </div>
  );
};

// Help helper for linking
const Link: React.FC<{ to: string; children: React.ReactNode; className?: string }> = ({ to, children, className }) => (
  <a href={to} className={className}>{children}</a>
);

export default Dashboard;
