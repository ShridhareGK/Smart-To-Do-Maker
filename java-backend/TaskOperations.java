public interface TaskOperations {

    void addTask(Task task);

    void viewTasks();

    void deleteTask(int taskId);

    void completeTask(int taskId);
}