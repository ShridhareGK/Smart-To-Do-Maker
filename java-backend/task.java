public class Task {

    // Private data members
    private int taskId;
    private String title;
    private String description;
    private String priority;
    private boolean completed;
    private int estimatedTime;

    // Constructor (original version - default 25 minutes)
    public Task(int taskId, String title, String description, String priority) {
        this(taskId, title, description, priority, 25);
    }

    // Constructor with custom estimated time
    public Task(int taskId, String title, String description,
                String priority, int estimatedTime) {
        this.taskId = taskId;
        this.title = title;
        this.description = description;
        this.priority = priority;
        this.estimatedTime = estimatedTime;
        this.completed = false;
    }

    // Getter methods
    public int getTaskId() {
        return taskId;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public String getPriority() {
        return priority;
    }

    public boolean isCompleted() {
        return completed;
    }

    public int getEstimatedTime() {
        return estimatedTime;
    }

    // Mark task as completed
    public void markCompleted() {
        completed = true;
    }

    public void markPending() {
        completed = false;
    }

    // Display task details
    public void displayTask() {
        System.out.println("Task ID: " + taskId);
        System.out.println("Title: " + title);
        System.out.println("Description: " + description);
        System.out.println("Priority: " + priority);
        System.out.println("Estimated Time: " + estimatedTime + " minutes");
        System.out.println("Completed: " + completed);
    }
}