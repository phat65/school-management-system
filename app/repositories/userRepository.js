const {Users, Students, Lecturers, Admins, Assistants, Roles, UserRoles, Majors, Departments, sequelize} = require("../models");

class UserRepository {
  // Find user by ID with role-specific data
  async findById(id, options = {}) {
    const include = [];
    
    if (options.includeRole !== false) {
      // Include Student data if exists
      include.push({
        model: Students,
        as: "student",
        attributes: ["user_id", "student_code", "major_id", "admission_year", "student_status"],
        required: false,
        include: [{
          model: Majors,
          as: "major",
          attributes: ["major_id", "major_code", "major_name"],
          required: false
        }]
      });

      // Include Lecturer data if exists
      include.push({
        model: Lecturers,
        as: "lecturer",
        attributes: ["user_id", "lecturer_code", "department_id", "academic_rank"],
        required: false,
        include: [{
          model: Departments,
          as: "department",
          attributes: ["department_id", "department_code", "department_name"],
          required: false
        }]
      });

      // Include Admin data if exists
      include.push({
        model: Admins,
        as: "admin",
        attributes: ["user_id", "admin_code"],
        required: false
      });

      // Include Assistant data if exists
      include.push({
        model: Assistants,
        as: "assistant",
        attributes: ["user_id", "assistant_code", "department_id"],
        required: false,
        include: [{
          model: Departments,
          as: "department",
          attributes: ["department_id", "department_code", "department_name"],
          required: false
        }]
      });

      // Include UserRole
      include.push({
        model: UserRoles,
        as: "user_role",
        required: false,
        include: [{
          model: Roles,
          as: "role",
          attributes: ["role_id", "role_name"],
          required: false
        }]
      });
    }

    const excludeAttrs = options.includePassword ? [] : ['password_hash'];
    
    return await Users.findByPk(id, {
      include: include.length > 0 ? include : undefined,
      attributes: {
        exclude: excludeAttrs
      }
    });
  }

  // Find user by email (case-insensitive)
  async findByEmail(identifier) {
    if (!identifier || typeof identifier !== 'string') {
      return null;
    }
    
    return await Users.findOne({
      where: sequelize.where(
        sequelize.fn("LOWER", sequelize.col("email")),
        identifier.toLowerCase()
      ),
      include: [
        { 
          model: Students, 
          as: "student",
          attributes: ["user_id", "student_code", "major_id"],
          required: false
        },
        { 
          model: Lecturers, 
          as: "lecturer",
          attributes: ["user_id", "lecturer_code", "department_id"],
          required: false
        },
        { 
          model: Admins, 
          as: "admin",
          attributes: ["user_id", "admin_code"],
          required: false
        },
        { 
          model: Assistants, 
          as: "assistant",
          attributes: ["user_id", "assistant_code", "department_id"],
          required: false
        }
      ]
    });
  }

  // Find user by username (case-insensitive)
  async findByUsername(identifier) {
    if (!identifier || typeof identifier !== 'string') {
      return null;
    }
    
    return await Users.findOne({
      where: sequelize.where(
        sequelize.fn("LOWER", sequelize.col("username")),
        identifier.toLowerCase()
      ),
      include: [
        {
          model: Students,
          as: "student",
          attributes: ["user_id", "student_code", "major_id"],
          required: false
        },
        {
          model: Lecturers,
          as: "lecturer",
          attributes: ["user_id", "lecturer_code", "department_id"],
          required: false
        },
        {
          model: Admins,
          as: "admin",
          attributes: ["user_id", "admin_code"],
          required: false
        },
        {
          model: Assistants,
          as: "assistant",
          attributes: ["user_id", "assistant_code", "department_id"],
          required: false
        }
      ]
    });
  }

  // Find user by student code
  async findByStudentCode(identifier) {
    if (!identifier || typeof identifier !== 'string') {
      return null;
    }

    const student = await Students.findOne({
      where: sequelize.where(
        sequelize.fn("LOWER", sequelize.col("student_code")),
        identifier.toLowerCase()
      ),
      include: [
        {
          model: Users,
          as: "user",
          required: true
        }
      ]
    });
    
    return student?.user || null;
  }

  // Find user by lecturer code
  async findByLecturerCode(identifier) {
    if (!identifier || typeof identifier !== 'string') {
      return null;
    }

    const lecturer = await Lecturers.findOne({
      where: sequelize.where(
        sequelize.fn("LOWER", sequelize.col("lecturer_code")),
        identifier.toLowerCase()
      ),
      include: [
        {
          model: Users,
          as: "user",
          required: true
        }
      ]
    });
    
    return lecturer?.user || null;
  }

  // Find user by admin code
  async findByAdminCode(identifier) {
    if (!identifier || typeof identifier !== 'string') {
      return null;
    }

    const admin = await Admins.findOne({
      where: sequelize.where(
        sequelize.fn("LOWER", sequelize.col("admin_code")),
        identifier.toLowerCase()
      ),
      include: [
        {
          model: Users,
          as: "user",
          required: true
        }
      ]
    });
    
    return admin?.user || null;
  }

  // Find user by assistant code
  async findByAssistantCode(identifier) {
    if (!identifier || typeof identifier !== 'string') {
      return null;
    }

    const assistant = await Assistants.findOne({
      where: sequelize.where(
        sequelize.fn("LOWER", sequelize.col("assistant_code")),
        identifier.toLowerCase()
      ),
      include: [
        {
          model: Users,
          as: "user",
          required: true
        }
      ]
    });
    
    return assistant?.user || null;
  }

  // Update user password hash
  async updatePasswordHash(userId, newPasswordHash, transaction = null) {
    return await Users.update(
      { 
        password_hash: newPasswordHash,
        password_changed_at: new Date(),
        updated_at: new Date()
      },
      { 
        where: { user_id: userId },
        transaction 
      }
    );
  }

  // Update last login timestamp
  async updateLastLogin(userId, transaction = null) {
    return await Users.update(
      { last_login_at: new Date() },
      { 
        where: { user_id: userId },
        transaction 
      }
    );
  }

  // Get user roles
  async getUserRoles(userId) {
    const userRole = await UserRoles.findOne({
      where: { user_id: userId, is_active: true },
      include: [
        {
          model: Roles,
          as: "role",
          attributes: ["role_name"],
          required: true
        }
      ]
    });

    return userRole?.role?.role_name ? [userRole.role.role_name] : [];
  }

  // Check if user exists by email
  async existsByEmail(email) {
    if (!email) return false;
    const count = await Users.count({
      where: sequelize.where(
        sequelize.fn("LOWER", sequelize.col("email")),
        email.toLowerCase()
      )
    });
    return count > 0;
  }

  // Check if user exists by username
  async existsByUsername(username) {
    if (!username) return false;
    const count = await Users.count({
      where: sequelize.where(
        sequelize.fn("LOWER", sequelize.col("username")),
        username.toLowerCase()
      )
    });
    return count > 0;
  }
}

module.exports = new UserRepository();