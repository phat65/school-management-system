const { Users, Roles, UserRoles, sequelize } = require("../../models");
const { param } = require("../../routes/authRouter");

exports.findByEmail = (email) => Users.findOne({ where: { email } });
exports.findById = (id) => Users.findByPk(id);

exports.findByIdentifier = async (identifier) => {
  const emailUser = await Users.findOne({
    where: sequelize.where(
      sequelize.fn('LOWER', sequelize.col('email')),
      identifier.toLowerCase()
    ),
  });
  if (emailUser) return emailUser;

  
  const usernameUser = await Users.findOne({ where: { username: identifier } });
  if (usernameUser) return usernameUser;

  const studentUser = await Users.findOne({ where: { student_code: identifier } });
  return studentUser;
};


exports.getUserRoles = async (userId) => {
  const rows = await Roles.findAll({
    include: [
      {
        model: UserRoles,
        as: "role_user",
        required: true,
        where: { user_id: userId },
        attributes: [],
      },
    ],
    attributes: ["role_name"],
  });
  return rows.map((r) => r.role_name);
};

function splitName(fullName) {
  if (!fullName) return { first_name: 'Unknown', last_name: '' };
  const parts = fullName.trim().split(/\s+/);
  const last = parts.pop();
  const first = parts.join(' ') || 'Unknown';
  return { first_name: first, last_name: last };
}

exports.createUserWithDefaultRole = async ({
  email,
  username,
  passwordHash,
  fullName,
  studentCode,
}) => {
  const t = await sequelize.transaction();
  try {
    const { first_name, last_name } = splitName(fullName);
    const user = await Users.create(
      {
        email,
        username,
        password_hash: passwordHash,
        full_name: fullName || null,
        first_name, 
        last_name,  
        student_code: studentCode || null,
        is_verified: 1,
      },
      { transaction: t }
    );

    const role = await Roles.findOne({
      where: { role_name: "student" },
      transaction: t,
    });
    if (role) {
      await UserRoles.create(
        {
          user_id: user.user_id,
          role_id: role.role_id,
          assigned_date: new Date(),
        },
        { transaction: t }
      );
    }

    await t.commit();
    return user.user_id;
  } catch (e) {
    await t.rollback();
    console.log("Error creating user with role")
    throw e;
  }
};
