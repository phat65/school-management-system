class StudentClassServiceInterface {
  async getStudentsByClass(classId) {
    throw new Error('getStudentsByClass must be implemented');
  }

  async getStudentsByClassPaginated(classId, options = {}) {
    throw new Error('getStudentsByClassPaginated must be implemented');
  }

  async getStudentsByClassWithAttendance(classId) {
    throw new Error('getStudentsByClassWithAttendance must be implemented');
  }

  async getStudentsByClassWithGrades(classId) {
    throw new Error('getStudentsByClassWithGrades must be implemented');
  }

  async getStudentsByClassWithSummary(classId) {
    throw new Error('findStudentsByClassWithSummary must be implemented');
  }
}

module.exports = StudentClassServiceInterface;