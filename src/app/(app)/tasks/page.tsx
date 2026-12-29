import { getTasksData } from "@/lib/data";
import { PageHeader } from "@/components/page-header";
import { TasksView } from "@/components/tasks/tasks-view";

export default async function TasksPage() {
  const { tasks, subtasks } = await getTasksData();

  return (
    <>
      <PageHeader
        title="Задачи"
        description="Личные дела, приоритеты, сроки и повторяющиеся задачи"
      />
      <TasksView tasks={tasks} subtasks={subtasks} />
    </>
  );
}
