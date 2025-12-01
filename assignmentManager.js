// Assignment Class
// Assignment Manager Project
// Demonstrates classes, observer pattern, async, and array methods.
class Assignment {
  #grade; // Private grade property

  constructor(assignmentName) {
    this.assignmentName = assignmentName;
    this.status = 'released';
    this.#grade = null;
  }

  setGrade(grade) {
    this.#grade = grade;
    this.status = grade > 50 ? 'pass' : 'fail';
  }

  getGrade() {
    return this.#grade;
  }
}

// Observer Class
class Observer {
  notify(studentName, assignmentName, status) {
    const messages = {
      'released': `Observer → ${studentName}, ${assignmentName} has been released.`,
      'working': `Observer → ${studentName} is working on ${assignmentName}.`,
      'submitted': `Observer → ${studentName} has submitted ${assignmentName}.`,
      'pass': `Observer → ${studentName} has passed ${assignmentName}`,
      'fail': `Observer → ${studentName} has failed ${assignmentName}`,
      'final reminder': `Observer → ${studentName}, final reminder for ${assignmentName}.`
    };
    
    if (messages[status]) {
      console.log(messages[status]);
    }
  }
}

// Student Class
class Student {
  constructor(fullName, email, observer) {
    this.fullName = fullName;
    this.email = email;
    this.assignmentStatuses = [];
    this.observer = observer;
    this.workingTimers = {}; // Track timers for working assignments
  }

  setFullName(name) {
    this.fullName = name;
  }

  setEmail(email) {
    this.email = email;
  }

  updateAssignmentStatus(name, grade = null) {
    let assignment = this.assignmentStatuses.find(a => a.assignmentName === name);
    
    if (!assignment) {
      // Assignment doesn't exist, create it
      assignment = new Assignment(name);
      this.assignmentStatuses.push(assignment);
      if (this.observer) {
        this.observer.notify(this.fullName, name, 'released');
      }
    } else if (grade !== null) {
      // Assignment exists and grade is provided
      assignment.setGrade(grade);
      if (this.observer) {
        this.observer.notify(this.fullName, name, assignment.status);
      }
    }
  }

  getAssignmentStatus(name) {
    const assignment = this.assignmentStatuses.find(a => a.assignmentName === name);
    
    if (!assignment) {
      return "Hasn't been assigned";
    }
    
    if (assignment.status === 'pass') {
      return 'Pass';
    } else if (assignment.status === 'fail') {
      return 'Fail';
    }
    
    return assignment.status;
  }

  async startWorking(assignmentName) {
    const assignment = this.assignmentStatuses.find(a => a.assignmentName === assignmentName);
    
    if (assignment) {
      assignment.status = 'working';
      if (this.observer) {
        this.observer.notify(this.fullName, assignmentName, 'working');
      }
      
      // Create a promise that resolves after 500ms
      const workPromise = new Promise(resolve => {
        this.workingTimers[assignmentName] = setTimeout(() => {
          delete this.workingTimers[assignmentName];
          resolve();
        }, 500);
      });
      
      await workPromise;
      
      // Only submit if still working (not interrupted by reminder)
      if (assignment.status === 'working') {
        this.submitAssignment(assignmentName);
      }
    }
  }

  submitAssignment(assignmentName) {
    const assignment = this.assignmentStatuses.find(a => a.assignmentName === assignmentName);
    
    if (assignment && assignment.status !== 'submitted' && assignment.status !== 'pass' && assignment.status !== 'fail') {
      // Clear any working timer
      if (this.workingTimers[assignmentName]) {
        clearTimeout(this.workingTimers[assignmentName]);
        delete this.workingTimers[assignmentName];
      }
      
      assignment.status = 'submitted';
      if (this.observer) {
        this.observer.notify(this.fullName, assignmentName, 'submitted');
      }
      
      // Simulate grading asynchronously
      setTimeout(() => {
        const grade = Math.random() * 100;
        assignment.setGrade(grade);
        if (this.observer) {
          this.observer.notify(this.fullName, assignmentName, assignment.status);
        }
      }, 500);
    }
  }

  getGrade() {
    const gradedAssignments = this.assignmentStatuses.filter(a => a.getGrade() !== null);
    
    if (gradedAssignments.length === 0) {
      return 0;
    }
    
    const total = gradedAssignments.reduce((sum, a) => sum + a.getGrade(), 0);
    return total / gradedAssignments.length;
  }
}

// ClassList
class ClassList {
  constructor(observer) {
    this.students = [];
    this.observer = observer;
  }

  addStudent(student) {
    this.students.push(student);
    console.log(`${student.fullName} has been added to the classlist.`);
  }

  removeStudent(studentName) {
    const index = this.students.findIndex(s => s.fullName === studentName);
    if (index !== -1) {
      this.students.splice(index, 1);
    }
  }

  findStudentByName(name) {
    return this.students.find(s => s.fullName === name);
  }

  findOutstandingAssignments(assignmentName = null) {
    const outstandingStudents = [];
    
    for (const student of this.students) {
      if (assignmentName) {
        // Check specific assignment
        const assignment = student.assignmentStatuses.find(a => a.assignmentName === assignmentName);
        if (assignment && assignment.status !== 'submitted' && assignment.status !== 'pass' && assignment.status !== 'fail') {
          outstandingStudents.push(student.fullName);
        }
      } else {
        // Check for any outstanding assignment
        const hasOutstanding = student.assignmentStatuses.some(a => 
          a.status === 'released' || a.status === 'working' || a.status === 'final reminder'
        );
        if (hasOutstanding) {
          outstandingStudents.push(student.fullName);
        }
      }
    }
    
    return outstandingStudents;
  }

  async releaseAssignmentsParallel(assignmentNames) {
    const promises = [];
    
    for (const student of this.students) {
      for (const assignmentName of assignmentNames) {
        promises.push(
          Promise.resolve().then(() => {
            student.updateAssignmentStatus(assignmentName);
          })
        );
      }
    }
    
    await Promise.all(promises);
  }

  sendReminder(assignmentName) {
    for (const student of this.students) {
      const assignment = student.assignmentStatuses.find(a => a.assignmentName === assignmentName);
      
      if (assignment && assignment.status !== 'submitted' && assignment.status !== 'pass' && assignment.status !== 'fail') {
        assignment.status = 'final reminder';
        if (this.observer) {
          this.observer.notify(student.fullName, assignmentName, 'final reminder');
        }
        
        // Submit the assignment immediately
        student.submitAssignment(assignmentName);
      }
    }
  }
}

// Example Usage/Output 
const observer = new Observer();
const classList = new ClassList(observer);

const s1 = new Student("Alice Smith", "alice@example.com", observer);
const s2 = new Student("Bob Jones", "bob@example.com", observer);

classList.addStudent(s1);
classList.addStudent(s2);

// Example of calling startWorking and sending reminders
classList.releaseAssignmentsParallel(["A1", "A2"]).then(() => {
  s1.startWorking("A1");
  s2.startWorking("A2");

  setTimeout(() => classList.sendReminder("A1"), 200);
});

