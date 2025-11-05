exports.getDashboard = (req, res) => {
  res.render('management/index', { title: "Dashboard" });
};
