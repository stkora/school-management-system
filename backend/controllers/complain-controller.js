const Complain = require('../models/complainSchema.js');

const complainCreate = async (req, res) => {
    try {
        const { complaint, date } = req.body || {};
        if (!complaint || !date) {
            return res.status(400).send({ message: 'Complaint and date are required' });
        }
        const result = await Complain.create({
            user: req.user.recordId,
            school: req.user.schoolId,
            date: new Date(date),
            complaint,
        });
        return res.status(201).send(result);
    } catch (err) {
        return res.status(500).send({ message: 'Unable to submit complaint' });
    }
};

const complainList = async (req, res) => {
    try {
        const complains = await Complain.find({ school: req.params.id }).populate('user', 'name');
        return res.send(complains.length ? complains : { message: 'No complaints found' });
    } catch (err) {
        return res.status(500).send({ message: 'Unable to load complaints' });
    }
};

module.exports = { complainCreate, complainList };
