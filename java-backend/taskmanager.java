import java.util.ArrayList;

public class TaskManager implements TaskOperations {

    private ArrayList<Task> tasks = new ArrayList<>();

    // Add a task
    public void addTask(Task task) {
        tasks.add(task);
        System.out.println("Task added successfully!");
    }

    // View all tasks
    public void viewTasks() {
        if (tasks.isEmpty()) {
            System.out.println("No tasks available.");
            return;
        }

        for (Task task : tasks) {
            System.out.println("-------------------");
            task.displayTask();
        }
    }

    // Delete a task
    public void deleteTask(int taskId) {
        boolean removed = tasks.removeIf(
            task -> task.getTaskId() == taskId
        );

        if (removed) {
            System.out.println("Task deleted successfully!");
        } else {
            System.out.println("Task not found!");
        }
    }

    // Mark a task as completed
    public void completeTask(int taskId) {
        for (Task task : tasks) {
            if (task.getTaskId() == taskId) {
                task.markCompleted();
                System.out.println("Task completed!");
                return;
            }
        }

        System.out.println("Task not found!");
    }

    // Toggle task completion status
    public void toggleTask(int taskId) {
        for (Task task : tasks) {
            if (task.getTaskId() == taskId) {

                if (task.isCompleted()) {
                    task.markPending();
                    System.out.println("Task marked as pending!");
                } else {
                    task.markCompleted();
                    System.out.println("Task completed!");
                }

                return;
            }
        }

        System.out.println("Task not found!");
    }

    // Get all tasks
    public ArrayList<Task> getTasks() {
        return tasks;
    }
}