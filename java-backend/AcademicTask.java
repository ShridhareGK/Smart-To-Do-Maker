public class AcademicTask extends Task {

    private String subject;

    public AcademicTask(int taskId, String title,
                        String description, String priority,
                        String subject) {

        super(taskId, title, description, priority);
        this.subject = subject;
    }

    @Override
    public void displayTask() {

        System.out.println("----- Academic Task -----");

        super.displayTask();

        System.out.println("Subject: " + subject);
    }
}