const Admin = require('../models/adminSchema.js');
const Student = require('../models/studentSchema.js');
const Teacher = require('../models/teacherSchema.js');
const { getUserProfile, saveUserProfile } = require('../services/user-profile');

const adminRegister = async (req, res) => {
    try {
        const { name, email, schoolName } = req.body || {};
        const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
        if (
            typeof name !== 'string' || !name.trim() ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) ||
            normalizedEmail !== (req.auth.email || '').toLowerCase() ||
            typeof schoolName !== 'string' || !schoolName.trim()
        ) {
            return res.status(400).send({ message: 'Name, matching email, and school name are required' });
        }

        const existingAccount = await getUserProfile(req.auth.uid);
        if (existingAccount) {
            return res.status(409).send({ message: 'This Firebase account already has a school role' });
        }

        const normalizedSchoolName = schoolName.trim();
        if (await Admin.findOne({ schoolName: normalizedSchoolName })) {
            return res.status(409).send({ message: 'School name already exists' });
        }

        const admin = await Admin.create({
            _id: req.auth.uid,
            name: name.trim(),
            email: normalizedEmail,
            role: 'Admin',
            schoolName: normalizedSchoolName,
        });
        await saveUserProfile(req.auth.uid, {
            role: 'Admin',
            recordId: admin._id,
            schoolId: admin._id,
            email: normalizedEmail,
            name: admin.name,
        });

        return res.status(201).send(admin);
    } catch (error) {
        return res.status(500).send({ message: 'Unable to register administrator' });
    }
};

const getAdminDetail = async (req, res) => {
    try {
        const admin = await Admin.findById(req.params.id);
        if (!admin) {
            return res.status(404).send({ message: 'No admin found' });
        }
        return res.send(admin);
    } catch (error) {
        return res.status(500).send({ message: 'Unable to load administrator' });
    }
};

const getAuthProfile = async (req, res) => {
    try {
        const models = { Admin, Student, Teacher };
        const Model = models[req.user.role];
        const account = Model && await Model.findById(req.user.recordId);
        if (!account) {
            return res.status(404).send({ message: 'Account profile not found' });
        }

        if (req.user.role === 'Student') {
            await account.populate('school', 'schoolName');
            await account.populate('sclassName', 'sclassName');
        } else if (req.user.role === 'Teacher') {
            await account.populate('school', 'schoolName');
            await account.populate('teachSclass', 'sclassName');
            await account.populate('teachSubject', 'subName sessions');
        }
        return res.send(account);
    } catch (error) {
        return res.status(500).send({ message: 'Unable to load account profile' });
    }
};

const getSchools = async (req, res) => {
    try {
        const admins = await Admin.find().sort({ schoolName: 1 });
        return res.send(admins.map(({ _id, schoolName }) => ({ _id, schoolName })));
    } catch (error) {
        return res.status(500).send({ message: 'Unable to load schools' });
    }
};

module.exports = { adminRegister, getAdminDetail, getAuthProfile, getSchools };
