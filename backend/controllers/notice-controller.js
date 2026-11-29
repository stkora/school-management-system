const Notice = require('../models/noticeSchema.js');

const noticeCreate = async (req, res) => {
    try {
        const { title, details, date } = req.body || {};
        if (!title || !details || !date) {
            return res.status(400).send({ message: 'Title, details, and date are required' });
        }
        const result = await Notice.create({
            title,
            details,
            date: new Date(date),
            school: req.user.schoolId,
        });
        return res.status(201).send(result);
    } catch (err) {
        return res.status(500).send({ message: 'Unable to create notice' });
    }
};

const noticeList = async (req, res) => {
    try {
        const notices = await Notice.find({ school: req.params.id });
        return res.send(notices.length ? notices : { message: 'No notices found' });
    } catch (err) {
        return res.status(500).send({ message: 'Unable to load notices' });
    }
};

const updateNotice = async (req, res) => {
    try {
        const fields = { title: req.body.title, details: req.body.details };
        if (req.body.date) {
            fields.date = new Date(req.body.date);
        }
        const result = await Notice.findByIdAndUpdate(req.params.id, { $set: fields });
        return result ? res.send(result) : res.status(404).send({ message: 'Notice not found' });
    } catch (error) {
        return res.status(500).send({ message: 'Unable to update notice' });
    }
}

const deleteNotice = async (req, res) => {
    try {
        const result = await Notice.findByIdAndDelete(req.params.id);
        return result ? res.send(result) : res.status(404).send({ message: 'Notice not found' });
    } catch (error) {
        return res.status(500).send({ message: 'Unable to delete notice' });
    }
}

const deleteNotices = async (req, res) => {
    try {
        const result = await Notice.deleteMany({ school: req.params.id })
        if (result.deletedCount === 0) {
            return res.send({ message: "No notices found to delete" })
        } else {
            return res.send(result)
        }
    } catch (error) {
        return res.status(500).send({ message: 'Unable to delete notices' });
    }
}

module.exports = { noticeCreate, noticeList, updateNotice, deleteNotice, deleteNotices };