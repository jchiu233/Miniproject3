// assignmentManager.js
// Assignment Manager Project
// Demonstrates classes, observer pattern, async/await, and array methods.

// ======================
// Assignment Class
// ======================
class Assignment {
  constructor(assignmentName) {
    this.assignmentName = assignmentName;
    this.status = "released"; // initial default
    this._grade = null;       // private by convention
  }

  /**
   * Set the numeric grade and update status to 'pass' or 'fail'.
   * Grade is > 50 -> 'pass', else 'fail'.
   */
  setGrade(grade) {
    this._grade = grade;
    if (grade > 50) {
      this.status = "pass";
    } else {
      this.status = "fail";
    }
  }

  /**
   * Internal helper for Student.getGrade().
   * Returns the numeric grade or NaN if none.
   */
  getNumericGrade() {
    return typeof this._grade === "number" ? this._grade : NaN;
  }
}

// ======================
// Observer Class (Observer Pattern)
// ======================
class Observer {
  /**
   * Print a notification whenever an assignment status changes.
   * Includes student name, assignment name, and status.
   */
  notify(student, assignmentName, status) {
    let message;

    if (status === "released") {
      message = `Observer \u2192 ${student.fullName}, ${assignmentName} has been released.`;
    } else if (status === "working") {
      message = `Observer \u2192 ${student.fullName} is working on ${assignmentName}.`;
    } else if (status === "submitted") {
      message = `Observer \u2192 ${student.fullName} has submitted ${assignmentName}.`;
    } else if (status === "pass") {
      message = `Observer \u2192 ${student.fullName} has passed ${assignmentName}`;
    } else if (status === "fail") {
      message = `Observer \u2192 ${student.fullName} has failed ${assignmentName}`;
    } else if (status === "final reminder") {
      message = `Observer \u2192 ${student.fullName}, final reminder for ${assignmentName}.`;
    } else {
      message = `Observer \u2192 ${student.fullName}, ${assignmentName} status: ${status}`;
    }

    console.log(message);
  }
}

// ======================
// Student Class
// ======================
class Student {
  /**
   * @param {string} fullName
   * @param {string} email
   * @param {Observer} observer
   */
  constructor(fullName, email, observer) {
    this.fullName = fullName;
    this.email = email;
    this.assignmentStatuses = []; // array of Assignment objects
    this.overallGrade = 0;
    this._observer = observer;

    // Map from assignmentName -> timeout ID for auto-submit
    this._pendingSubmissions = new Map();
  }

  setFullName(name) {
    this.fullName = name;
  }

  setEmail(email) {
    this.email = email;
  }

  /**
   * Helper to find an Assignment object for this student.
   */
  _findAssignment(assignmentName) {
    return this.assignmentStatuses.find(
      (a) => a.assignmentName === assignmentName
    );
  }

  /**
   * Helper to create a new Assignment (status can be overridden).
   */
  _createAssignment(assignmentName, status = "released") {
    const assignment = new Assignment(assignmentName);
    assignment.status = status;
    this.assignmentStatuses.push(assignment);
    this._notify(assignment);
    return assignment;
  }

  /**
   * Notify the observer about the current assignment status.
   */
  _notify(assignment) {
    if (this._observer) {
      this._observer.notify(this, assignment.assignmentName, assignment.status);
    }
  }

  /**
   * updateAssignmentStatus(name, grade?).
   * - If assignment doesn't exist, create it with status 'released'.
   * - If grade is given and assignment exists, call setGrade().
   */
  updateAssignmentStatus(assignmentName, grade) {
    let assignment = this._findAssignment(assignmentName);

    if (!assignment) {
      assignment = this._createAssignment(assignmentName, "released");
    }

    if (typeof grade === "number") {
      assignment.setGrade(grade);
      this._notify(assignment);
    }

    return assignment;
  }

  /**
   * getAssignmentStatus(name):
   * Returns "Pass", "Fail", or "Hasn't been assigned",
   * or the raw status if it's something like 'working'.
   */
  getAssignmentStatus(assignmentName) {
    const assignment = this._findAssignment(assignmentName);
    if (!assignment) {
      return "Hasn't been assigned";
    }

    if (assignment.status === "pass") {
      return "Pass";
    }
    if (assignment.status === "fail") {
      return "Fail";
    }

    return assignment.status;
  }

  /**
   * startWorking(name):
   * - Set status to "working".
   * - Wait 500ms asynchronously before calling submitAssignment,
   *   unless a reminder causes early submission.
   */
  startWorking(assignmentName) {
    let assignment = this._findAssignment(assignmentName);
    if (!assignment) {
      // If not already released, create it
      assignment = this._createAssignment(assignmentName, "released");
    }

    assignment.status = "working";
    this._notify(assignment);

    // Clear any existing pending submission
    if (this._pendingSubmissions.has(assignmentName)) {
      clearTimeout(this._pendingSubmissions.get(assignmentName));
    }

    const timeoutId = setTimeout(() => {
      this.submitAssignment(assignmentName);
    }, 500);

    this._pendingSubmissions.set(assignmentName, timeoutId);
  }

  /**
   * submitAssignment(name):
   * - Change status to "submitted".
   * - Wait 500ms asynchronously, then assign a random grade 0–100
   *   and update status to pass/fail via setGrade().
   */
  submitAssignment(assignmentName) {
    let assignment = this._findAssignment(assignmentName);
    if (!assignment) {
      assignment = this._createAssignment(assignmentName, "released");
    }

    // If already submitted or graded, do nothing
    if (
      assignment.status === "submitted" ||
      assignment.status === "pass" ||
      assignment.status === "fail"
    ) {
      return;
    }

    // Cancel any auto-submit timer
    if (this._pendingSubmissions.has(assignmentName)) {
      clearTimeout(this._pendingSubmissions.get(assignmentName));
      this._pendingSubmissions.delete(assignmentName);
    }

    assignment.status = "submitted";
    this._notify(assignment);

    setTimeout(() => {
      const grade = Math.floor(Math.random() * 101); // 0–100
      assignment.setGrade(grade);
      this._notify(assignment);
      // Update overall grade cache
      this.getGrade();
    }, 500);
  }

  /**
   * Called by ClassList.sendReminder.
   * - Set status to "final reminder".
   * - Trigger observer notification.
   * - Force submission (even if still working / not started).
   */
  receiveReminder(assignmentName) {
    let assignment = this._findAssignment(assignmentName);
    if (!assignment) {
      assignment = this._createAssignment(assignmentName, "final reminder");
    } else {
      assignment.status = "final reminder";
      this._notify(assignment);
    }

    // Immediately submit
    this.submitAssignment(assignmentName);
  }

  /**
   * getGrade():
   * Returns average of grades for all assignments that have grades.
   */
  getGrade() {
    const gradedAssignments = this.assignmentStatuses.filter(
      (a) => !isNaN(a.getNumericGrade())
    );

    if (gradedAssignments.length === 0) {
      this.overallGrade = 0;
      return 0;
    }

    const sum = gradedAssignments.reduce(
      (acc, a) => acc + a.getNumericGrade(),
      0
    );
    const avg = sum / gradedAssignments.length;
    this.overallGrade = avg;
    return avg;
  }
}

// ======================
// ClassList (array of students)
// ======================
class ClassList {
  constructor(observer) {
    this.observer = observer;
    this.students = [];
  }

  /**
   * Add a new student (Student instance).
   * Prints "X has been added to the classlist."
   */
  addStudent(student) {
    this.students.push(student);
    console.log(`${student.fullName} has been added to the classlist.`);
  }

  /**
   * Remove a student by object or by full name.
   */
  removeStudent(studentOrName) {
    const name =
      typeof studentOrName === "string"
        ? studentOrName
        : studentOrName.fullName;

    this.students = this.students.filter((s) => s.fullName !== name);
  }

  /**
   * Find a student by full name.
   */
  findStudentByName(fullName) {
    return this.students.find((s) => s.fullName === fullName) || null;
  }

  /**
   * findOutstandingAssignments(assignmentName?):
   * - If assignmentName is given, returns names of students who have NOT
   *   completed that assignment (not submitted/pass/fail).
   * - If no assignmentName is given, returns names of students who have
   *   any assignment that is released/working/final reminder (not yet submitted).
   */
  findOutstandingAssignments(assignmentName) {
    const result = [];

    if (assignmentName) {
      this.students.forEach((student) => {
        const assignment = student.assignmentStatuses.find(
          (a) => a.assignmentName === assignmentName
        );

        if (!assignment) {
          // Hasn't been assigned -> outstanding
          result.push(student.fullName);
        } else if (
          assignment.status !== "submitted" &&
          assignment.status !== "pass" &&
          assignment.status !== "fail"
        ) {
          result.push(student.fullName);
        }
      });
    } else {
      this.students.forEach((student) => {
        const hasOutstanding = student.assignmentStatuses.some(
          (a) =>
            a.status === "released" ||
            a.status === "working" ||
            a.status === "final reminder"
        );
        if (hasOutstanding) {
          result.push(student.fullName);
        }
      });
    }

    return result;
  }

  /**
   * Release assignments in parallel using Promise.all.
   * assignmentNames: array of strings.
   */
  releaseAssignmentsParallel(assignmentNames) {
    const promises = assignmentNames.map((name) => {
      return new Promise((resolve) => {
        // simulate async release
        setTimeout(() => {
          this.students.forEach((student) => {
            student.updateAssignmentStatus(name);
          });
          resolve();
        }, 0);
      });
    });

    return Promise.all(promises);
  }

  /**
   * sendReminder(assignmentName):
   * Notifies all students who have not yet completed the assignment,
   * sets status to "final reminder", and forces submission.
   */
  sendReminder(assignmentName) {
    this.students.forEach((student) => {
      const assignment = student.assignmentStatuses.find(
        (a) => a.assignmentName === assignmentName
      );

      const completed =
        assignment &&
        (assignment.status === "submitted" ||
          assignment.status === "pass" ||
          assignment.status === "fail");

      if (!completed) {
        student.receiveReminder(assignmentName);
      }
    });
  }
}

// ======================
// Example usage (from spec)
// You can comment this out when submitting if they don't want example code.
// ======================
//
// const observer = new Observer();
// const classList = new ClassList(observer);
//
// const s1 = new Student("Alice Smith", "alice@example.com", observer);
// const s2 = new Student("Bob Jones", "bob@example.com", observer);
//
// classList.addStudent(s1);
// classList.addStudent(s2);
//
// classList.releaseAssignmentsParallel(["A1", "A2"]).then(() => {
//   s1.startWorking("A1");
//   s2.startWorking("A2");
//
//   setTimeout(() => classList.sendReminder("A1"), 200);
// });


// Export for testing environments (if needed)
if (typeof module !== "undefined") {
  module.exports = { Assignment, Observer, Student, ClassList };
}
