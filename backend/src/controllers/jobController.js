const Job = require('../models/Job');

const getJobs = async (req, res, next) => {
  try {
    const jobs = await Job.find({ userId: req.user.id });
    res.json(jobs);
  } catch (err) {
    next(err);
  }
};

const createJob = async (req, res, next) => {
  try {
    const { company, role, status, date, notes } = req.body;

    if (!company || !company.trim()) {
      return res.status(400).json({ error: 'company is required' });
    }
    if (!role || !role.trim()) {
      return res.status(400).json({ error: 'role is required' });
    }

    const job = await Job.create({
      userId: req.user.id,
      company: company.trim(),
      role: role.trim(),
      status,
      date,
      notes,
    });

    res.status(201).json(job);
  } catch (err) {
    next(err);
  }
};

const updateJob = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    if (job.userId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { company, role, status, date, notes } = req.body;
    const updated = await Job.findByIdAndUpdate(
      req.params.id,
      { company, role, status, date, notes },
      { new: true, runValidators: true }
    );

    res.json(updated);
  } catch (err) {
    next(err);
  }
};

const deleteJob = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    if (job.userId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    await Job.findByIdAndDelete(req.params.id);
    res.json({ message: 'Job deleted' });
  } catch (err) {
    next(err);
  }
};

module.exports = { getJobs, createJob, updateJob, deleteJob };
