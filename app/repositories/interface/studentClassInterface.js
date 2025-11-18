class studentCassInterface {
  async findStudentsByClass(classId, options = {}) {
    throw new Error('findStudentsByClass must be implemented');
  }

  async findStudentsByClassPaginated(classId, options = {}) {
    throw new Error('findStudentsByClassPaginated must be implemented');
  }

  async findStudentsByClassWithAttendance(classId) {
    throw new Error('findStudentsByClassWithAttendance must be implemented');
  }

  async findStudentsByClassWithGrades(classId) {
    throw new Error('findStudentsByClassWithGrades must be implemented');
  }

  async findStudentsByClassWithSummary(classId) {
    throw new Error('findStudentsByClassWithSummary must be implemented');
  }
}

module.exports = studentCassInterface;