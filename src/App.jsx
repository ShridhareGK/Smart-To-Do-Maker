import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, CheckCircle2, Circle, Trash2, Calendar, Clock, Tag, 
  Sparkles, CheckSquare, BarChart3, AlertCircle, Play, Pause, 
  RotateCcw, Shield, Layers, Filter, Search, Sun, Moon, Volume2, 
  VolumeX, ChevronRight, Zap, Target, Award, ListTodo, Sliders, ArrowUpRight, TrendingUp
} from 'lucide-react';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, AreaChart, Area
} from 'recharts';
const API_BASE_URL = "https://smart-to-do-backend-6lih.onrender.com";

// Simple web audio tone generator for audio feedback without external assets
const playSound = (type, enabled = true) => {
  if (!enabled) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'complete') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15); // A5
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    } else if (type === 'add') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(300, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(600, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.12);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    } else if (type === 'delete') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(110, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    }
  } catch (e) {
    // Audio context fallback gracefully handles silent mode
  }
};

// Rule-based NLP parser to extract tags, urgency, due dates, subtasks, and durations
const parseSmartTask = (input) => {
  let title = input;
  let priority = 'medium';
  let category = 'General';
  let estimatedTime = 25; // default 25 min pomodoro
  let dueDate = '';
  let extractedSubtasks = [];

  // Extract High/Urgent priority keywords
  if (/\b(urgent|asap|high priority|critical|p1|p0|important)\b/i.test(input)) {
    priority = 'high';
    title = title.replace(/\b(urgent|asap|high priority|critical|p1|p0|important)\b/gi, '');
  } else if (/\b(low priority|minor|someday|p3|p4)\b/i.test(input)) {
    priority = 'low';
    title = title.replace(/\b(low priority|minor|someday|p3|p4)\b/gi, '');
  }

  // Extract Category / Tags (#work, #health, etc.)
  const tagMatch = input.match(/#(\w+)/);
  if (tagMatch) {
    category = tagMatch[1].charAt(0).toUpperCase() + tagMatch[1].slice(1);
    title = title.replace(/#\w+/, '');
  } else {
    // Keyword based categorization fallback
    if (/\b(buy|groceries|shopping|store|pay|order)\b/i.test(input)) category = 'Shopping';
    else if (/\b(email|code|bug|meeting|project|report|client|presentation|fix)\b/i.test(input)) category = 'Work';
    else if (/\b(gym|run|workout|doctor|meds|health|water|walk)\b/i.test(input)) category = 'Health';
    else if (/\b(clean|laundry|dishes|cook|house|prep)\b/i.test(input)) category = 'Personal';
  }

  // Extract duration (e.g. 45m, 2h, 30 min, 1 hour)
  const timeMatch = input.match(/(\d+)\s*(m|min|mins|minutes|h|hr|hrs|hours)/i);
  if (timeMatch) {
    const val = parseInt(timeMatch[1], 10);
    const unit = timeMatch[2].toLowerCase();
    if (unit.startsWith('h')) {
      estimatedTime = val * 60;
    } else {
      estimatedTime = val;
    }
    title = title.replace(timeMatch[0], '');
  }

  // Extract Due Dates
  const today = new Date();
  if (/\btoday\b/i.test(input)) {
    dueDate = today.toISOString().split('T')[0];
    title = title.replace(/\btoday\b/gi, '');
  } else if (/\btomorrow\b/i.test(input)) {
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    dueDate = tomorrow.toISOString().split('T')[0];
    title = title.replace(/\btomorrow\b/gi, '');
  } else if (/\bnext week\b/i.test(input)) {
    const nextWeek = new Date(today);
    nextWeek.setDate(nextWeek.getDate() + 7);
    dueDate = nextWeek.toISOString().split('T')[0];
    title = title.replace(/\bnext week\b/gi, '');
  }

  // Smart Subtask Auto-Generation based on intent
  const cleanTitleLower = title.toLowerCase().trim();
  if (cleanTitleLower.includes('grocery') || cleanTitleLower.includes('shopping')) {
    extractedSubtasks = ['Make a list', 'Check pantry', 'Grab reusable bags'];
  } else if (cleanTitleLower.includes('presentation') || cleanTitleLower.includes('slides')) {
    extractedSubtasks = ['Draft outline', 'Design slide deck', 'Practice delivery'];
  } else if (cleanTitleLower.includes('travel') || cleanTitleLower.includes('pack')) {
    extractedSubtasks = ['Pack clothes', 'Gather toiletries', 'Check travel documents'];
  } else if (cleanTitleLower.includes('code') || cleanTitleLower.includes('build') || cleanTitleLower.includes('app')) {
    extractedSubtasks = ['Define requirements', 'Write implementation', 'Test & debug'];
  }

  // Clean up excess white spaces
  title = title.replace(/\s+/g, ' ').trim();
  if (!title) title = input; // Fallback if all was scrubbed

  return {
    title,
    priority,
    category,
    estimatedTime,
    dueDate: dueDate || new Date().toISOString().split('T')[0],
    subtasks: extractedSubtasks.map((st, i) => ({ id: i + 1, text: st, completed: false }))
  };
};

export default function App() {
  // Local state persistence
  const [tasks, setTasks] = useState(() => {
    const saved = localStorage.getItem('smart_todo_tasks');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { }
    }
    return [
      {
        id: 1,
        title: 'Complete project proposal slides #Work',
        cleanTitle: 'Complete project proposal slides',
        priority: 'high',
        category: 'Work',
        dueDate: new Date().toISOString().split('T')[0],
        estimatedTime: 45,
        completed: false,
        createdAt: new Date().toISOString(),
        subtasks: [
          { id: 101, text: 'Draft executive summary', completed: true },
          { id: 102, text: 'Review quarterly figures', completed: false }
        ]
      },
      {
        id: 2,
        title: '30 mins workout at gym #Health',
        cleanTitle: 'Workout at gym',
        priority: 'medium',
        category: 'Health',
        dueDate: new Date().toISOString().split('T')[0],
        estimatedTime: 30,
        completed: true,
        createdAt: new Date().toISOString(),
        subtasks: []
      },
      {
        id: 3,
        title: 'Buy weekly groceries #Shopping',
        cleanTitle: 'Buy weekly groceries',
        priority: 'low',
        category: 'Shopping',
        dueDate: new Date().toISOString().split('T')[0],
        estimatedTime: 25,
        completed: true,
        createdAt: new Date().toISOString(),
        subtasks: []
      }
    ];
  });

  const [inputVal, setInputVal] = useState('');
  const [activeTab, setActiveTab] = useState('list'); // 'list', 'matrix', 'stats'
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterPriority, setFilterPriority] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [darkMode, setDarkMode] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Active Timer state (Focus / Pomodoro Mode)
  const [activeTimerTaskId, setActiveTimerTaskId] = useState(null);
  const [timerSecondsLeft, setTimerSecondsLeft] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  // Real-time Preview smart details during typing
  const liveSmartPreview = useMemo(() => {
    if (!inputVal.trim()) return null;
    return parseSmartTask(inputVal);
  }, [inputVal]);

  // Persist tasks
  useEffect(() => {
    localStorage.setItem('smart_todo_tasks', JSON.stringify(tasks));
  }, [tasks]);
  useEffect(() => {
  const loadTasksFromBackend = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/tasks`);

      if (!response.ok) {
        throw new Error('Failed to fetch tasks');
      }

      const backendTasks = await response.json();

      // Keep existing local tasks if the backend is empty.
      if (backendTasks.length > 0) {
        const formattedTasks = backendTasks.map((task, index) => ({
          id: Date.now() + index,
          serverId: task.id,
          title: task.description || task.title,
          cleanTitle: task.title,
          priority: task.priority,
          category: 'General',
          dueDate: new Date().toISOString().split('T')[0],
          estimatedTime: task.estimatedTime,
          completed: task.completed,
          createdAt: new Date().toISOString(),
          subtasks: []
        }));

        setTasks(formattedTasks);
      }
    } catch (error) {
      console.error('Backend connection error:', error);
    }
  };

  loadTasksFromBackend();
}, []);

  // Focus Timer effect
  useEffect(() => {
    let interval = null;
    if (isTimerRunning && timerSecondsLeft > 0) {
      interval = setInterval(() => {
        setTimerSecondsLeft((prev) => prev - 1);
      }, 1000);
    } else if (timerSecondsLeft === 0 && isTimerRunning) {
      setIsTimerRunning(false);
      playSound('complete', soundEnabled);
      alert('Focus timer complete! Great job!');
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, timerSecondsLeft, soundEnabled]);

  const handleAddTask = async (e) => {
  e?.preventDefault();
  if (!inputVal.trim()) return;

  const parsed = parseSmartTask(inputVal);

  const formData = new URLSearchParams();
  formData.append('title', parsed.title);
  formData.append('description', inputVal);
  formData.append('priority', parsed.priority);
  formData.append('estimatedTime', String(parsed.estimatedTime));

  try {
    const response = await fetch(`${API_BASE_URL}/tasks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: formData.toString()
    });

    if (!response.ok) {
      throw new Error('Could not save task to backend');
    }

    const result = await response.json();

    const newTask = {
      id: Date.now(),
      serverId: result.id,
      title: inputVal,
      cleanTitle: parsed.title,
      priority: parsed.priority,
      category: parsed.category,
      dueDate: parsed.dueDate,
      estimatedTime: parsed.estimatedTime,
      completed: false,
      createdAt: new Date().toISOString(),
      subtasks: parsed.subtasks
    };

    setTasks(prevTasks => [newTask, ...prevTasks]);
    setInputVal('');
    playSound('add', soundEnabled);

  } catch (error) {
    console.error('Backend error:', error);
    alert('Unable to save task. Please check your backend connection.');
  }
};

  const toggleTaskCompletion = async (id) => {
  const task = tasks.find(t => t.id === id);
  if (!task) return;

  const nextState = !task.completed;

  try {
    // Update the Java backend if this task has a backend ID.
    if (task.serverId) {
      const response = await fetch(
        `${API_BASE_URL}/tasks/${task.serverId}/complete`,
        { method: 'PUT' }
      );

      if (!response.ok) {
        throw new Error('Failed to update task completion');
      }
    }

    setTasks(prevTasks =>
      prevTasks.map(t =>
        t.id === id ? { ...t, completed: nextState } : t
      )
    );

    if (nextState) playSound('complete', soundEnabled);

  } catch (error) {
    console.error('Completion update error:', error);
    alert('Unable to update task in the backend.');
  }
};

  const deleteTask = async (id) => {
  const task = tasks.find(t => t.id === id);
  if (!task) return;

  try {
    if (task.serverId) {
      const response = await fetch(
        `${API_BASE_URL}/tasks/${task.serverId}`,
        { method: 'DELETE' }
      );

      if (!response.ok) {
        throw new Error('Failed to delete task');
      }
    }

    setTasks(prevTasks => prevTasks.filter(t => t.id !== id));

    playSound('delete', soundEnabled);

    if (activeTimerTaskId === id) {
      setIsTimerRunning(false);
      setActiveTimerTaskId(null);
    }

  } catch (error) {
    console.error('Delete error:', error);
    alert('Unable to delete task from the backend.');
  }
};

  const toggleSubtask = (taskId, subtaskId) => {
    setTasks(tasks.map(task => {
      if (task.id === taskId) {
        const updatedSubtasks = task.subtasks.map(st => 
          st.id === subtaskId ? { ...st, completed: !st.completed } : st
        );
        return { ...task, subtasks: updatedSubtasks };
      }
      return task;
    }));
  };

  const startFocusTimer = (task) => {
    setActiveTimerTaskId(task.id);
    setTimerSecondsLeft(task.estimatedTime * 60);
    setIsTimerRunning(true);
  };

  const formatTimerTime = (secs) => {
    const mins = Math.floor(secs / 60);
    const remainderSecs = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remainderSecs.toString().padStart(2, '0')}`;
  };

  // Categories list derived dynamically
  const categories = useMemo(() => {
    const set = new Set(['All', 'Work', 'Personal', 'Health', 'Shopping']);
    tasks.forEach(t => set.add(t.category));
    return Array.from(set);
  }, [tasks]);

  // Filtered tasks computation
  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      const matchesCategory = filterCategory === 'All' || task.category === filterCategory;
      const matchesPriority = filterPriority === 'All' || task.priority === filterPriority;
      const matchesSearch = task.cleanTitle.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            task.category.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesPriority && matchesSearch;
    });
  }, [tasks, filterCategory, filterPriority, searchQuery]);

  // Dynamic productivity statistics & Chart Data
  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const pending = total - completed;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    const totalEstMinutes = tasks.filter(t => !t.completed).reduce((acc, curr) => acc + (curr.estimatedTime || 0), 0);

    // Recharts Data Sets
    const pieData = [
      { name: 'Completed', value: completed, color: '#10b981' },
      { name: 'Pending', value: pending, color: '#6366f1' }
    ];

    const priorityData = [
      { name: 'High', count: tasks.filter(t => t.priority === 'high').length, fill: '#ef4444' },
      { name: 'Medium', count: tasks.filter(t => t.priority === 'medium').length, fill: '#f59e0b' },
      { name: 'Low', count: tasks.filter(t => t.priority === 'low').length, fill: '#10b981' }
    ];

    // Mock weekly activity dataset based on tasks
    const weeklyData = [
      { day: 'Mon', completed: 2, total: 3 },
      { day: 'Tue', completed: 4, total: 5 },
      { day: 'Wed', completed: 3, total: 4 },
      { day: 'Thu', completed: 5, total: 6 },
      { day: 'Fri', completed: 2, total: 3 },
      { day: 'Sat', completed: completed, total: total },
      { day: 'Sun', completed: 0, total: 1 }
    ];

    return { total, completed, pending, completionRate, totalEstMinutes, pieData, priorityData, weeklyData };
  }, [tasks]);

  return (
    <div className={`min-h-screen transition-colors duration-300 ${darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-800'} font-sans`}>
      
      {/* HEADER BAR */}
      <header className={`border-b sticky top-0 z-30 backdrop-blur-md ${darkMode ? 'bg-slate-900/80 border-slate-800' : 'bg-white/80 border-slate-200'}`}>
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-gradient-to-tr from-indigo-500 to-violet-500 rounded-xl shadow-lg shadow-indigo-500/20 text-white">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h1 className="font-bold text-xl leading-tight bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
                Smart To-Do Maker
              </h1>
              <p className="text-xs text-slate-400 hidden sm:block">AI-Powered Intent Parsing & Interactive Analytics</p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              title={soundEnabled ? "Mute Audio SFX" : "Enable Audio SFX"}
              className={`p-2 rounded-lg border transition-all ${
                darkMode 
                  ? 'border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-300' 
                  : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-600'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-indigo-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
            </button>

            <button
              onClick={() => setDarkMode(!darkMode)}
              className={`p-2 rounded-lg border transition-all ${
                darkMode 
                  ? 'border-slate-800 bg-slate-900 hover:bg-slate-800 text-amber-400' 
                  : 'border-slate-200 bg-white hover:bg-slate-100 text-indigo-600'
              }`}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* ACTIVE FOCUS TIMER BANNER (IF ACTIVE) */}
      {activeTimerTaskId && (
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-4 py-2.5 shadow-md">
          <div className="max-w-6xl mx-auto flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
              <span className="text-xs sm:text-sm font-medium">Focus Mode Active:</span>
              <span className="font-mono text-base font-bold bg-white/20 px-2 py-0.5 rounded">
                {formatTimerTime(timerSecondsLeft)}
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <button 
                onClick={() => setIsTimerRunning(!isTimerRunning)} 
                className="p-1.5 bg-white/20 hover:bg-white/30 rounded-md text-white text-xs font-medium flex items-center gap-1 transition"
              >
                {isTimerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isTimerRunning ? 'Pause' : 'Resume'}
              </button>
              <button 
                onClick={() => { setActiveTimerTaskId(null); setIsTimerRunning(false); }} 
                className="p-1.5 bg-white/10 hover:bg-white/20 rounded-md text-white/80 hover:text-white text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MAIN CONTAINER */}
      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">

        {/* SMART INPUT FORM */}
        <div className={`p-4 sm:p-5 rounded-2xl border transition-all ${
          darkMode 
            ? 'bg-slate-900/90 border-indigo-500/30 shadow-xl shadow-indigo-950/20' 
            : 'bg-white border-indigo-200 shadow-xl shadow-indigo-100/50'
        }`}>
          <form onSubmit={handleAddTask} className="space-y-3">
            <div className="relative">
              <input
                type="text"
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                placeholder="Try typing: 'Buy groceries urgent tomorrow 20m #Shopping' or 'Presentation for client p1 1h'"
                className={`w-full pl-4 pr-12 py-3.5 rounded-xl border text-sm sm:text-base outline-none transition-all ${
                  darkMode 
                    ? 'bg-slate-950 border-slate-800 focus:border-indigo-500 text-slate-100 placeholder-slate-500' 
                    : 'bg-slate-50 border-slate-200 focus:border-indigo-500 text-slate-800 placeholder-slate-400'
                }`}
              />
              <button
                type="submit"
                className="absolute right-2 top-2 bottom-2 px-4 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-medium rounded-lg text-sm flex items-center space-x-1 transition shadow-md"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Add Task</span>
              </button>
            </div>

            {/* REALTIME SMART PARSER PREVIEW */}
            {liveSmartPreview && (
              <div className={`p-3 rounded-xl border text-xs sm:text-sm flex flex-wrap gap-2 items-center animate-fadeIn ${
                darkMode ? 'bg-indigo-950/40 border-indigo-800/50 text-indigo-200' : 'bg-indigo-50 border-indigo-200 text-indigo-900'
              }`}>
                <span className="font-semibold flex items-center gap-1 text-indigo-400">
                  <Sparkles className="w-3.5 h-3.5" /> Smart Parsed:
                </span>
                <span className="font-medium bg-white/10 px-2 py-0.5 rounded border border-white/10">
                  Title: "{liveSmartPreview.title}"
                </span>
                <span className={`px-2 py-0.5 rounded font-semibold capitalize ${
                  liveSmartPreview.priority === 'high' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                  liveSmartPreview.priority === 'medium' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' :
                  'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                }`}>
                  {liveSmartPreview.priority} Priority
                </span>
                <span className="bg-slate-800/30 px-2 py-0.5 rounded flex items-center gap-1">
                  <Tag className="w-3 h-3" /> {liveSmartPreview.category}
                </span>
                <span className="bg-slate-800/30 px-2 py-0.5 rounded flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {liveSmartPreview.estimatedTime}m est.
                </span>
                {liveSmartPreview.subtasks.length > 0 && (
                  <span className="bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded border border-purple-500/30">
                    +{liveSmartPreview.subtasks.length} Auto Subtasks
                  </span>
                )}
              </div>
            )}
          </form>

          {/* QUICK SUGGESTIONS / SMART TEMPLATES */}
          <div className="mt-3 pt-3 border-t border-slate-800/30 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-400 font-medium">Quick Smart Templates:</span>
            {[
              "Prepare quarterly presentation #Work urgent 45m",
              "Weekly Grocery Shopping #Shopping 30m",
              "Morning workout session #Health 30m",
              "Review pull requests #Work p1 20m"
            ].map((tmpl, idx) => (
              <button
                key={idx}
                onClick={() => setInputVal(tmpl)}
                className={`px-2.5 py-1 rounded-lg border transition ${
                  darkMode 
                    ? 'border-slate-800 bg-slate-900/60 hover:bg-slate-800 text-slate-300' 
                    : 'border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-600'
                }`}
              >
                + {tmpl.split(' ')[0]} {tmpl.split(' ')[1]}
              </button>
            ))}
          </div>
        </div>

        {/* VIEW NAVIGATION & SEARCH/FILTERS */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          {/* TAB BUTTONS */}
          <div className={`p-1 rounded-xl border flex items-center space-x-1 ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-slate-200/60 border-slate-200'
          }`}>
            <button
              onClick={() => setActiveTab('list')}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium flex items-center space-x-1.5 transition ${
                activeTab === 'list'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ListTodo className="w-4 h-4" />
              <span>Smart List</span>
            </button>
            <button
              onClick={() => setActiveTab('matrix')}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium flex items-center space-x-1.5 transition ${
                activeTab === 'matrix'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>Eisenhower Matrix</span>
            </button>
            <button
              onClick={() => setActiveTab('stats')}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium flex items-center space-x-1.5 transition ${
                activeTab === 'stats'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>Analytics & Charts</span>
            </button>
          </div>

          {/* SEARCH & FILTER CONTROLS */}
          {activeTab === 'list' && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:flex-initial">
                <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter tasks..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`pl-8 pr-3 py-1.5 text-xs sm:text-sm rounded-lg border outline-none ${
                    darkMode 
                      ? 'bg-slate-900 border-slate-800 text-slate-100 placeholder-slate-500 focus:border-indigo-500' 
                      : 'bg-white border-slate-200 text-slate-800 placeholder-slate-400 focus:border-indigo-500'
                  }`}
                />
              </div>

              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className={`py-1.5 px-2.5 text-xs sm:text-sm rounded-lg border outline-none ${
                  darkMode ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                {categories.map(cat => <option key={cat} value={cat}>{cat} Category</option>)}
              </select>

              <select
                value={filterPriority}
                onChange={(e) => setFilterPriority(e.target.value)}
                className={`py-1.5 px-2.5 text-xs sm:text-sm rounded-lg border outline-none ${
                  darkMode ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                <option value="All">All Priority</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          )}
        </div>

        {/* TAB 1: SMART TASK LIST VIEW */}
        {activeTab === 'list' && (
          <div className="space-y-3">
            {filteredTasks.length === 0 ? (
              <div className={`text-center py-12 rounded-2xl border ${
                darkMode ? 'bg-slate-900/40 border-slate-800 text-slate-500' : 'bg-white border-slate-200 text-slate-400'
              }`}>
                <CheckSquare className="w-12 h-12 mx-auto mb-3 opacity-40" />
                <p className="text-base font-medium">No tasks found matching criteria</p>
                <p className="text-xs text-slate-500 mt-1">Try adding a new smart task above or clearing filters.</p>
              </div>
            ) : (
              filteredTasks.map((task) => (
                <div
                  key={task.id}
                  className={`p-4 rounded-xl border transition-all hover:border-indigo-500/40 ${
                    task.completed 
                      ? (darkMode ? 'bg-slate-900/30 border-slate-800/60 opacity-60' : 'bg-slate-100/60 border-slate-200 opacity-70')
                      : (darkMode ? 'bg-slate-900 border-slate-800/80 shadow-md' : 'bg-white border-slate-200 shadow-sm')
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start space-x-3 flex-1">
                      <button
                        onClick={() => toggleTaskCompletion(task.id)}
                        className="mt-0.5 text-indigo-500 hover:text-indigo-400 transition"
                      >
                        {task.completed ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-500 fill-emerald-500/10" />
                        ) : (
                          <Circle className="w-5 h-5 text-slate-400 hover:text-indigo-500" />
                        )}
                      </button>

                      <div className="flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`font-medium text-sm sm:text-base ${
                            task.completed ? 'line-through text-slate-500' : (darkMode ? 'text-slate-100' : 'text-slate-800')
                          }`}>
                            {task.cleanTitle}
                          </span>

                          <span className={`px-2 py-0.5 text-[10px] uppercase font-bold rounded-full ${
                            task.priority === 'high' ? 'bg-red-500/15 text-red-400 border border-red-500/20' :
                            task.priority === 'medium' ? 'bg-amber-500/15 text-amber-400 border border-amber-500/20' :
                            'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                          }`}>
                            {task.priority}
                          </span>

                          <span className={`px-2 py-0.5 text-[10px] font-medium rounded-full ${
                            darkMode ? 'bg-slate-800 text-slate-300' : 'bg-slate-200 text-slate-700'
                          }`}>
                            #{task.category}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 pt-1">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-indigo-400" />
                            {task.estimatedTime} mins
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                            Due: {task.dueDate}
                          </span>
                        </div>

                        {task.subtasks && task.subtasks.length > 0 && (
                          <div className="mt-3 pt-2 border-t border-slate-800/40 space-y-1.5">
                            <div className="text-xs font-semibold text-slate-400 flex items-center justify-between">
                              <span>Subtasks ({task.subtasks.filter(s => s.completed).length}/{task.subtasks.length})</span>
                            </div>
                            <div className="space-y-1">
                              {task.subtasks.map((sub) => (
                                <div key={sub.id} className="flex items-center space-x-2 text-xs">
                                  <input
                                    type="checkbox"
                                    checked={sub.completed}
                                    onChange={() => toggleSubtask(task.id, sub.id)}
                                    className="rounded border-slate-700 text-indigo-600 focus:ring-0"
                                  />
                                  <span className={sub.completed ? 'line-through text-slate-500' : (darkMode ? 'text-slate-300' : 'text-slate-600')}>
                                    {sub.text}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      {!task.completed && (
                        <button
                          onClick={() => startFocusTimer(task)}
                          title="Start Focus Timer"
                          className="p-1.5 text-xs font-medium bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 rounded-lg transition border border-indigo-500/20 flex items-center gap-1"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span className="hidden sm:inline">Focus</span>
                        </button>
                      )}
                      <button
                        onClick={() => deleteTask(task.id)}
                        className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 2: EISENHOWER MATRIX VIEW */}
        {activeTab === 'matrix' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className={`p-4 rounded-2xl border ${darkMode ? 'bg-red-950/20 border-red-900/40' : 'bg-red-50/50 border-red-200'}`}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-red-400 text-sm flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4" /> Quadrant 1: Urgent & Important
                </h3>
                <span className="text-xs bg-red-500/20 text-red-300 px-2 py-0.5 rounded font-mono">
                  {tasks.filter(t => !t.completed && t.priority === 'high').length} Tasks
                </span>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {tasks.filter(t => !t.completed && t.priority === 'high').map(t => (
                  <div key={t.id} className={`p-2.5 rounded-lg border text-xs flex justify-between items-center ${
                    darkMode ? 'bg-slate-900 border-red-900/30' : 'bg-white border-red-100'
                  }`}>
                    <span className="font-medium text-slate-200">{t.cleanTitle}</span>
                    <button onClick={() => toggleTaskCompletion(t.id)} className="text-xs text-indigo-400 hover:underline">Done</button>
                  </div>
                ))}
              </div>
            </div>

            <div className={`p-4 rounded-2xl border ${darkMode ? 'bg-indigo-950/20 border-indigo-900/40' : 'bg-indigo-50/50 border-indigo-200'}`}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-indigo-400 text-sm flex items-center gap-1.5">
                  <Calendar className="w-4 h-4" /> Quadrant 2: Important, Not Urgent
                </h3>
                <span className="text-xs bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded font-mono">
                  {tasks.filter(t => !t.completed && t.priority === 'medium').length} Tasks
                </span>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {tasks.filter(t => !t.completed && t.priority === 'medium').map(t => (
                  <div key={t.id} className={`p-2.5 rounded-lg border text-xs flex justify-between items-center ${
                    darkMode ? 'bg-slate-900 border-indigo-900/30' : 'bg-white border-indigo-100'
                  }`}>
                    <span className="font-medium text-slate-200">{t.cleanTitle}</span>
                    <button onClick={() => toggleTaskCompletion(t.id)} className="text-xs text-indigo-400 hover:underline">Done</button>
                  </div>
                ))}
              </div>
            </div>

            <div className={`p-4 rounded-2xl border ${darkMode ? 'bg-amber-950/20 border-amber-900/40' : 'bg-amber-50/50 border-amber-200'}`}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-amber-400 text-sm flex items-center gap-1.5">
                  <Zap className="w-4 h-4" /> Quadrant 3: Urgent, Less Important
                </h3>
                <span className="text-xs bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded font-mono">
                  {tasks.filter(t => !t.completed && t.priority === 'low').length} Tasks
                </span>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {tasks.filter(t => !t.completed && t.priority === 'low').map(t => (
                  <div key={t.id} className={`p-2.5 rounded-lg border text-xs flex justify-between items-center ${
                    darkMode ? 'bg-slate-900 border-amber-900/30' : 'bg-white border-amber-100'
                  }`}>
                    <span className="font-medium text-slate-200">{t.cleanTitle}</span>
                    <button onClick={() => toggleTaskCompletion(t.id)} className="text-xs text-indigo-400 hover:underline">Done</button>
                  </div>
                ))}
              </div>
            </div>

            <div className={`p-4 rounded-2xl border ${darkMode ? 'bg-emerald-950/20 border-emerald-900/40' : 'bg-emerald-50/50 border-emerald-200'}`}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-emerald-400 text-sm flex items-center gap-1.5">
                  <Award className="w-4 h-4" /> Completed Archive
                </h3>
                <span className="text-xs bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded font-mono">
                  {stats.completed} Done
                </span>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {tasks.filter(t => t.completed).map(t => (
                  <div key={t.id} className={`p-2.5 rounded-lg border text-xs flex justify-between items-center opacity-70 ${
                    darkMode ? 'bg-slate-900 border-emerald-900/30' : 'bg-white border-emerald-100'
                  }`}>
                    <span className="line-through text-slate-400">{t.cleanTitle}</span>
                    <button onClick={() => toggleTaskCompletion(t.id)} className="text-xs text-slate-400 hover:underline">Undo</button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: PRODUCTIVITY ANALYTICS & RECHARTS GRAPH VIEW */}
        {}
        {activeTab === 'stats' && (
          <div className="space-y-6">
            {/* OVERVIEW STAT CARDS */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className={`p-5 rounded-2xl border ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                <div className="text-xs text-slate-400 font-medium mb-1">Completion Rate</div>
                <div className="text-3xl font-extrabold text-indigo-400">{stats.completionRate}%</div>
                <div className="w-full bg-slate-800 h-2 rounded-full mt-3 overflow-hidden">
                  <div className="bg-indigo-500 h-full rounded-full transition-all duration-500" style={{ width: `${stats.completionRate}%` }}></div>
                </div>
              </div>

              <div className={`p-5 rounded-2xl border ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                <div className="text-xs text-slate-400 font-medium mb-1">Pending Work Duration</div>
                <div className="text-3xl font-extrabold text-purple-400">{Math.round(stats.totalEstMinutes / 60 * 10) / 10} hrs</div>
                <div className="text-xs text-slate-500 mt-2">Estimated focused effort remaining</div>
              </div>

              <div className={`p-5 rounded-2xl border ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                <div className="text-xs text-slate-400 font-medium mb-1">Tasks Completed</div>
                <div className="text-3xl font-extrabold text-emerald-400">{stats.completed} / {stats.total}</div>
                <div className="text-xs text-slate-500 mt-2">Keep up the steady momentum!</div>
              </div>
            </div>

            {/* CHARTS GRID SECTION */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* DONUT CHART: COMPLETION STATUS */}
              <div className={`p-5 rounded-2xl border ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                <h3 className="font-bold text-sm mb-2 text-slate-300 flex items-center gap-2">
                  <Target className="w-4 h-4 text-emerald-400" /> Completion Ratio
                </h3>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={stats.pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {stats.pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <RechartsTooltip 
                        contentStyle={{ 
                          backgroundColor: darkMode ? '#0f172a' : '#ffffff', 
                          borderColor: darkMode ? '#334155' : '#cbd5e1',
                          borderRadius: '8px',
                          fontSize: '12px'
                        }} 
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex justify-center gap-6 text-xs mt-1">
                  <span className="flex items-center gap-1.5 text-emerald-400">
                    <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block"></span>
                    Completed ({stats.completed})
                  </span>
                  <span className="flex items-center gap-1.5 text-indigo-400">
                    <span className="w-3 h-3 rounded-full bg-indigo-500 inline-block"></span>
                    Pending ({stats.pending})
                  </span>
                </div>
              </div>

              {/* BAR CHART: PRIORITY BREAKDOWN */}
              <div className={`p-5 rounded-2xl border ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                <h3 className="font-bold text-sm mb-2 text-slate-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-400" /> Tasks by Priority
                </h3>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.priorityData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#1e293b' : '#f1f5f9'} />
                      <XAxis dataKey="name" stroke={darkMode ? '#94a3b8' : '#64748b'} fontSize={12} />
                      <YAxis stroke={darkMode ? '#94a3b8' : '#64748b'} fontSize={12} allowDecimals={false} />
                      <RechartsTooltip 
                        contentStyle={{ 
                          backgroundColor: darkMode ? '#0f172a' : '#ffffff', 
                          borderColor: darkMode ? '#334155' : '#cbd5e1',
                          borderRadius: '8px',
                          fontSize: '12px'
                        }} 
                      />
                      <Bar dataKey="count" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

            </div>

            {/* AREA CHART: WEEKLY PRODUCTIVITY TREND */}
            <div className={`p-5 rounded-2xl border ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
              <h3 className="font-bold text-sm mb-2 text-slate-300 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-400" /> Weekly Activity Trend
              </h3>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={stats.weeklyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#1e293b' : '#f1f5f9'} />
                    <XAxis dataKey="day" stroke={darkMode ? '#94a3b8' : '#64748b'} fontSize={12} />
                    <YAxis stroke={darkMode ? '#94a3b8' : '#64748b'} fontSize={12} allowDecimals={false} />
                    <RechartsTooltip 
                      contentStyle={{ 
                        backgroundColor: darkMode ? '#0f172a' : '#ffffff', 
                        borderColor: darkMode ? '#334155' : '#cbd5e1',
                        borderRadius: '8px',
                        fontSize: '12px'
                      }} 
                    />
                    <Area type="monotone" dataKey="completed" stroke="#6366f1" fillOpacity={1} fill="url(#colorCompleted)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* CATEGORY BREAKDOWN LIST */}
            <div className={`p-5 rounded-2xl border ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
              <h3 className="font-bold text-sm mb-4 text-slate-300">Category Distribution</h3>
              <div className="space-y-3">
                {categories.filter(c => c !== 'All').map(cat => {
                  const catTasks = tasks.filter(t => t.category === cat);
                  const count = catTasks.length;
                  const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                  return (
                    <div key={cat} className="space-y-1">
                      <div className="flex justify-between text-xs font-medium">
                        <span className="text-slate-300">#{cat}</span>
                        <span className="text-slate-400">{count} tasks ({pct}%)</span>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div className="bg-gradient-to-r from-indigo-500 to-purple-500 h-full rounded-full" style={{ width: `${pct}%` }}></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        )}

      </main>
    </div>
  );
}