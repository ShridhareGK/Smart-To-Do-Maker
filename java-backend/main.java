
import java.util.Scanner;

public class Main {

    public static void main(String[] args) {

        Scanner sc = new Scanner(System.in);
        TaskManager manager = new TaskManager();

        int choice;
        int taskId = 1;

        do {
            System.out.println("\n===== SMART TO-DO MAKER =====");
            System.out.println("1. Add Task");
            System.out.println("2. View Tasks");
            System.out.println("3. Complete Task");
            System.out.println("4. Delete Task");
            System.out.println("5. Exit");

            System.out.print("Enter your choice: ");
            choice = Integer.parseInt(sc.nextLine());

            switch (choice) {

                case 1:

    System.out.println("Select Task Type:");
    System.out.println("1. Academic Task");
    System.out.println("2. Personal Task");

    System.out.print("Enter task type: ");
    int type = Integer.parseInt(sc.nextLine());

    System.out.print("Enter task title: ");
    String title = sc.nextLine();

    System.out.print("Enter description: ");
    String description = sc.nextLine();

    System.out.print("Enter priority: ");
    String priority = sc.nextLine();

    Task task = null;

    if (type == 1) {

        System.out.print("Enter subject: ");
        String subject = sc.nextLine();

        task = new AcademicTask(
            taskId++, title, description, priority, subject
        );

    } else if (type == 2) {

        System.out.print("Enter category: ");
        String category = sc.nextLine();

        task = new PersonalTask(
            taskId++, title, description, priority, category
        );

    } else {
        System.out.println("Invalid task type!");
        break;
    }

    manager.addTask(task);
    break;
    

                case 2:
                    manager.viewTasks();
                    break;

                case 3:
                    System.out.print("Enter task ID: ");
                    int completeId = Integer.parseInt(sc.nextLine());

                    manager.completeTask(completeId);
                    break;

                case 4:
                    System.out.print("Enter task ID: ");
                    int deleteId = Integer.parseInt(sc.nextLine());

                    manager.deleteTask(deleteId);
                    break;

                case 5:
                    System.out.println("Thank you for using Smart To-Do Maker!");
                    break;

                default:
                    System.out.println("Invalid choice! Try again.");
            }

        } while (choice != 5);

        sc.close();
    }
}
