'use strict';
const bcrypt = require('bcryptjs');
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    /**
     * Add seed commands here.
     *
     * Example:
     * await queryInterface.bulkInsert('People', [{
     *   name: 'John Doe',
     *   isBetaMember: false
     * }], {});
    */
    const saltRounds = 10;
    const adminPassword = await bcrypt.hash('admin', saltRounds);
    const lecturerPassword = await bcrypt.hash('lecturer', saltRounds);
    const studentPassword = await bcrypt.hash('student', saltRounds);
    

    await queryInterface.bulkInsert('Users', [
       {
        //id : 1
        username: 'admin',
        email: 'admin@usth.edu.vn',
        password_hash: adminPassword,
        first_name: 'Joe',
        last_name: 'Cenna',
        full_name: 'Joe Cenna',
        date_of_birth: '2000-10-22',
        gender: 'male',
        phone: '0123456789',
        address: 'New York, USA',
        avatar_url: 'app/public/images/1',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        //id : 2
        username: 'lecturer',
        email: 'lecturer@gmail.com',
        password_hash: lecturerPassword,
        first_name: 'Hoa',
        last_name: 'Le',
        full_name: 'Hoa Le',
        date_of_birth: '1998-08-19',
        gender: 'female',
        phone: '1234123456',
        address: 'Ha Noi, Viet Nam',
        avatar_url: 'app/public/images/2',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        //id : 3
        username: 'student',
        email: 'student@gmail.com',
        password_hash: studentPassword,
        first_name: 'Hung',
        last_name: 'Nguyen',
        full_name: 'Hung Nguyen',
        date_of_birth: '2002-02-15',
        gender: 'male',
        phone: '7869302029',
        address: 'Ho Chi Minh, Viet Nam',
        avatar_url: 'app/public/images/3',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        //id : 4
        username: 'student2',
        email: 'student2@gmail.com',
        password_hash: studentPassword,
        first_name: 'Hai',
        last_name: 'Vu',
        full_name: 'Hai Vu',
        date_of_birth: '2002-08-23',
        gender: 'male',
        phone: '321321123',
        address: 'Ho Chi Minh, Viet Nam',
        avatar_url: 'app/public/images/4',
        created_at: new Date(),
        updated_at: new Date()
      },
        {
        //id :5
        username: 'Vuongminh',
        email: 'student.22ba13254@usth.edu.vn',
        password_hash: studentPassword,
        first_name: 'Hai',
        last_name: 'Vu',
        full_name: 'Hai Vu',
        date_of_birth: '2002-08-23',
        gender: 'male',
        phone: '321321123',
        address: 'Ho Chi Minh, Viet Nam',
        avatar_url: 'app/public/images/4',
        created_at: new Date(),
        updated_at: new Date()
      },
    ])
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add commands to revert seed here.
     *
     * Example:
     * await queryInterface.bulkDelete('People', null, {});
     */
    await queryInterface.bulkDelete('Users', null, {});
  }
};
