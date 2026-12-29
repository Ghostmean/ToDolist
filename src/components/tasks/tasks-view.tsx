"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  Calendar,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronUp,
  ListTodo,
  Pencil,
  Plus,
  Repeat,
  Search,
  Trash2,
} from "lucide-react";
import {
  createSubtask,
  createTask,
  deleteSubtask,
  deleteTask,
  setSubtaskDone,
  setTaskStatus,
  updateTask,
} from "@/lib/actions/tasks";
import { formatDate } from "@/lib/format";
import type {
  Recurrence,
  Subtask,
  Task,
  TaskPriority,
  TaskStatus,
  TaskType,
} from "@/lib/domain";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

const ALL = "__all__";
const priorityLabels: Record<TaskPriority, string> = {
  low: "Низкий",
  medium: "Средний",
  high: "Высокий",
};
const statusLabels: Record<TaskStatus, string> = {
  todo: "К выполнению",
  in_progress: "В работе",
  done: "Готово",
};
const recurrenceLabels: Record<Recurrence, string> = {
  none: "Без повтора",
  daily: "Ежедневно",
  weekly: "Еженедельно",
  monthly: "Ежемесячно",
};
const taskTypeLabels: Record<TaskType, string> = {
  debt: "Долг/Плата",
  income: "Получение денег",
  task: "Простая задача",
  meeting: "Встреча",
};
const taskTypeColors: Record<TaskType, string> = {
  debt: "rose-600",
  income: "emerald-600",
  task: "amber-600",
  meeting: "sky-600",
};

export function TasksView({
  tasks,
  subtasks,
}: {
  tasks: Task[];
  subtasks: Subtask[];
}) {
  const [statusFilter, setStatusFilter] = useState<string>(ALL);
  const [priorityFilter, setPriorityFilter] = useState<string>(ALL);
  const [viewMode, setViewMode] = useState<"day" | "week" | "month">("week");
  const [query, setQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [subtaskTitle, setSubtaskTitle] = useState("");
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [deletingSubtask, setDeletingSubtask] = useState<Subtask | null>(null);
  const [isPending, startTransition] = useTransition();

  const today = new Date().toISOString().slice(0, 10);

  const subtasksByTask = useMemo(() => {
    const map = new Map<string, Subtask[]>();
    for (const item of subtasks) {
      const list = map.get(item.task_id) ?? [];
      list.push(item);
      map.set(item.task_id, list);
    }
    return map;
  }, [subtasks]);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return tasks
      .filter((task) => {
        if (statusFilter !== ALL && task.status !== statusFilter) return false;
        if (priorityFilter !== ALL && task.priority !== priorityFilter) return false;
        if (search && !`${task.title} ${task.description}`.toLowerCase().includes(search))
          return false;
        return true;
      })
      .sort((a, b) => {
        if (a.status === "done" && b.status !== "done") return 1;
        if (a.status !== "done" && b.status === "done") return -1;
        if (a.due_date && b.due_date) return a.due_date.localeCompare(b.due_date);
        if (a.due_date) return -1;
        if (b.due_date) return 1;
        return b.created_at.localeCompare(a.created_at);
      });
  }, [tasks, statusFilter, priorityFilter, query]);

  function handleStatus(task: Task, status: TaskStatus) {
    startTransition(async () => {
      const result = await setTaskStatus(task.id, status);
      if ("error" in result) toast.error(result.error);
    });
  }

  function handleDeleteTask() {
    if (!deletingTask) return;
    const id = deletingTask.id;
    startTransition(async () => {
      const result = await deleteTask(id);
      if ("error" in result) toast.error(result.error);
      else {
        toast.success("Задача удалена");
        setDeletingTask(null);
      }
    });
  }

  function handleDeleteSubtask() {
    if (!deletingSubtask) return;
    const id = deletingSubtask.id;
    startTransition(async () => {
      const result = await deleteSubtask(id);
      if ("error" in result) toast.error(result.error);
      else {
        toast.success("Подзадача удалена");
        setDeletingSubtask(null);
      }
    });
  }

  function handleAddSubtask(taskId: string) {
    if (!subtaskTitle.trim()) return;
    const title = subtaskTitle.trim();
    startTransition(async () => {
      const result = await createSubtask(taskId, { title });
      if ("error" in result) toast.error(result.error);
      else setSubtaskTitle("");
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={statusFilter} onValueChange={setStatusFilter}>
          <TabsList>
            <TabsTrigger value={ALL}>Все ({tasks.length})</TabsTrigger>
            <TabsTrigger value="todo">
              К выполнению ({tasks.filter((t) => t.status === "todo").length})
            </TabsTrigger>
            <TabsTrigger value="in_progress">
              В работе ({tasks.filter((t) => t.status === "in_progress").length})
            </TabsTrigger>
            <TabsTrigger value="done">
              Готово ({tasks.filter((t) => t.status === "done").length})
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setViewMode("day")}
            className={viewMode === "day" ? "text-primary" : ""}
          >
            <Calendar className="size-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setViewMode("week")}
            className={viewMode === "week" ? "text-primary" : ""}
          >
            <Calendar className="size-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setViewMode("month")}
            className={viewMode === "month" ? "text-primary" : ""}
          >
            <Calendar className="size-4" />
          </Button>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="size-4" />
          Новая задача
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-48">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск по задачам..."
            className="pl-8"
          />
        </div>
        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Все приоритеты</SelectItem>
            <SelectItem value="high">Высокий</SelectItem>
            <SelectItem value="medium">Средний</SelectItem>
            <SelectItem value="low">Низкий</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ListTodo}
          title="Задач не найдено"
          description="Создайте задачу или измените фильтры"
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((task) => {
            const taskSubtasks = subtasksByTask.get(task.id) ?? [];
            const doneSubtasks = taskSubtasks.filter((s) => s.is_done).length;
            const overdue = task.status !== "done" && !!task.due_date && task.due_date < today;
            const isExpanded = expanded === task.id;
            const taskType = task.type as TaskType;
            const typeLabel = taskTypeLabels[taskType];
            const typeColor = taskTypeColors[taskType];

            return (
                <div
                  key={task.id}
                  className="rounded-xl border bg-card p-4 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <Checkbox
                      checked={task.status === "done"}
                      onCheckedChange={(checked) =>
                        handleStatus(task, checked ? "done" : "todo")
                      }
                      disabled={isPending}
                      className="mt-0.5"
                      aria-label="Отметить выполненной"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p
                          className={`font-medium ${
                            task.status === "done"
                              ? "text-muted-foreground line-through"
                              : ""
                          }`}
                        >
                          {task.title}
                        </p>
                        {typeLabel && (
                          <Badge
                            variant="outline"
                            className={typeColor}
                          >
                            {typeLabel}
                          </Badge>
                        )}
                        {task.priority === "high" && (
                          <Badge variant="destructive">Высокий</Badge>
                        )}
                        {task.priority === "low" && (
                          <Badge variant="secondary">Низкий</Badge>
                        )}
                      </div>
                      {task.description && (
                        <p className="mt-1 text-sm text-muted-foreground">
                          {task.description}
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                        {task.due_date && (
                          <span
                            className={`flex items-center gap-1 ${
                              overdue ? "text-rose-600 dark:text-rose-400" : ""
                            }`}
                          >
                            <CalendarClock className="size-3.5" />
                            {formatDate(task.due_date, "d MMM yyyy")}
                            {overdue && " · просрочено"}
                          </span>
                        )}
                        {task.recurrence !== "none" && (
                          <span className="flex items-center gap-1">
                            <Repeat className="size-3.5" />
                            {recurrenceLabels[task.recurrence]}
                          </span>
                        )}
                        {taskSubtasks.length > 0 && (
                          <span>
                            Подзадачи: {doneSubtasks}/{taskSubtasks.length}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Select
                        value={task.status}
                        onValueChange={(value) =>
                          handleStatus(task, value as TaskStatus)
                        }
                      >
                        <SelectTrigger className="h-8 w-36 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {(Object.keys(statusLabels) as TaskStatus[]).map(
                            (status) => (
                              <SelectItem key={status} value={status}>
                                {statusLabels[status]}
                              </SelectItem>
                            ),
                          )}
                        </SelectContent>
                      </Select>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        onClick={() => {
                          setExpanded(isExpanded ? null : task.id);
                          setSubtaskTitle("");
                        }}
                        aria-label="Подзадачи"
                      >
                        {isExpanded ? (
                          <ChevronUp className="size-4" />
                        ) : (
                          <ChevronDown className="size-4" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        onClick={() => {
                          setEditing(task);
                          setDialogOpen(true);
                        }}
                        aria-label="Редактировать"
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 text-destructive hover:text-destructive"
                        onClick={() => setDeletingTask(task)}
                        aria-label="Удалить"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>

                {isExpanded && (
                  <div className="mt-4 space-y-2 border-t pt-3 pl-7">
                    {taskSubtasks.map((subtask) => (
                      <div
                        key={subtask.id}
                        className="flex items-center gap-2 text-sm"
                      >
                        <Checkbox
                          checked={subtask.is_done}
                          disabled={isPending}
                          onCheckedChange={(checked) =>
                            startTransition(async () => {
                              const result = await setSubtaskDone(
                                subtask.id,
                                Boolean(checked),
                              );
                              if ("error" in result) toast.error(result.error);
                            })
                          }
                        />
                        <span
                          className={
                            subtask.is_done
                              ? "text-muted-foreground line-through"
                              : ""
                          }
                        >
                          {subtask.title}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="ml-auto size-7 text-muted-foreground hover:text-destructive"
                          onClick={() => setDeletingSubtask(subtask)}
                          aria-label="Удалить подзадачу"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    ))}
                    <div className="flex gap-2 pt-1">
                      <Input
                        value={subtaskTitle}
                        onChange={(e) => setSubtaskTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddSubtask(task.id);
                          }
                        }}
                        placeholder="Новая подзадача"
                        className="h-8 text-sm"
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isPending || !subtaskTitle.trim()}
                        onClick={() => handleAddSubtask(task.id)}
                      >
                        <Check className="size-3.5" />
                        Добавить
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <TaskDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        task={editing}
        onSaved={() => setDialogOpen(false)}
      />

      <AlertDialog
        open={deletingTask !== null}
        onOpenChange={(open) => !open && setDeletingTask(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Удалить задачу?</AlertDialogTitle>
            <AlertDialogDescription>
              Задача и её подзадачи будут удалены без возможности восстановления.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteTask}
              disabled={isPending}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Удалить
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={deletingSubtask !== null}
        onOpenChange={(open) => !open && setDeletingSubtask(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Удалить подзадачу?</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteSubtask}
              disabled={isPending}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Удалить
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function TaskDialog({
  open,
  onOpenChange,
  task,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task: Task | null;
  onSaved: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <TaskForm
          key={task?.id ?? "new"}
          onOpenChange={onOpenChange}
          task={task}
          onSaved={onSaved}
        />
      )}
    </Dialog>
  );
}

function TaskForm({
  onOpenChange,
  task,
  onSaved,
}: {
  onOpenChange: (open: boolean) => void;
  task: Task | null;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [priority, setPriority] = useState<TaskPriority>(
    task?.priority ?? "medium",
  );
  const [type, setType] = useState<TaskType>(task?.type ?? "task");
  const [dueDate, setDueDate] = useState(task?.due_date ?? "");
  const [recurrence, setRecurrence] = useState<Recurrence>(
    task?.recurrence ?? "none",
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    const payload = {
      title,
      description,
      priority,
      due_date: dueDate || null,
      recurrence,
      type,
    };

    startTransition(async () => {
      const result = task
        ? await updateTask(task.id, payload)
        : await createTask(payload);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      toast.success(task ? "Задача обновлена" : "Задача создана");
      onSaved();
    });
  }

  return (
    <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{task ? "Редактировать задачу" : "Новая задача"}</DialogTitle>
          <DialogDescription>
            Опишите задачу, срок и при необходимости повторение
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="task-title">Название</Label>
            <Input
              id="task-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Что нужно сделать?"
              maxLength={200}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="task-description">Описание</Label>
            <Textarea
              id="task-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Детали (необязательно)"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Приоритет</Label>
              <Select
                value={priority}
                onValueChange={(v) => setPriority(v as TaskPriority)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(priorityLabels) as TaskPriority[]).map((p) => (
                    <SelectItem key={p} value={p}>
                      {priorityLabels[p]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Тип</Label>
              <Select
                value={type}
                onValueChange={(v) => setType(v as TaskType)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(taskTypeLabels) as TaskType[]).map((t) => (
                    <SelectItem key={t} value={t}>
                      {taskTypeLabels[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Повторение</Label>
              <Select
                value={recurrence}
                onValueChange={(v) => setRecurrence(v as Recurrence)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(recurrenceLabels) as Recurrence[]).map((r) => (
                    <SelectItem key={r} value={r}>
                      {recurrenceLabels[r]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Срок</Label>
              <Input
                id="task-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="task-due">Срок</Label>
            <Input
              id="task-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Отмена
            </Button>
            <Button type="submit" disabled={isPending}>
              {task ? "Сохранить" : "Создать"}
            </Button>
          </DialogFooter>
      </form>
    </DialogContent>
  );
}
