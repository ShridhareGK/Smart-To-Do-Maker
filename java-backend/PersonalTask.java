public class PersonalTask extends Task {

    private String category;

    public PersonalTask(int taskId, String title,
                        String description, String priority,
                        String category) {

        super(taskId, title, description, priority);
        this.category = category;
    }

    @Override
    public void displayTask() {

        System.out.println("----- Personal Task -----");

        super.displayTask();

        System.out.println("Category: " + category);
    }
}