const Timetable = require('../models/timetableSchema.js');
const Sclass = require('../models/sclassSchema.js');
const Subject = require('../models/subjectSchema.js');
const Teacher = require('../models/teacherSchema.js');

const VALID_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

const toMinutes = (time) => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
};

const overlaps = (startA, endA, startB, endB) =>
    toMinutes(startA) < toMinutes(endB) && toMinutes(startB) < toMinutes(endA);

const validateSlotPayload = async (body, schoolId, excludeId = null) => {
    const { sclassName, subject, teacher, dayOfWeek, startTime, endTime, room } = body || {};
    if (!sclassName || !subject || !VALID_DAYS.includes(dayOfWeek) || !TIME_RE.test(startTime || '') || !TIME_RE.test(endTime || '')) {
        return { error: 'Class, subject, valid day (Monday-Saturday), and HH:MM start/end times are required', status: 400 };
    }
    if (toMinutes(startTime) >= toMinutes(endTime)) {
        return { error: 'End time must be after start time', status: 400 };
    }

    const [studentClass, subjectDoc] = await Promise.all([
        Sclass.findOne({ _id: sclassName, school: schoolId }),
        Subject.findOne({ _id: subject, school: schoolId }),
    ]);
    if (!studentClass) {
        return { error: 'Selected class was not found in your school', status: 400 };
    }
    if (!subjectDoc || String(subjectDoc.sclassName) !== String(sclassName)) {
        return { error: 'Selected subject does not belong to this class', status: 400 };
    }

    const resolvedTeacherId = teacher || (subjectDoc.teacher ? String(subjectDoc.teacher) : null);
    if (resolvedTeacherId) {
        const teacherDoc = await Teacher.findOne({ _id: resolvedTeacherId, school: schoolId });
        if (!teacherDoc) {
            return { error: 'Selected teacher was not found in your school', status: 400 };
        }
    }

    const dayEntries = await Timetable.find({ school: schoolId, dayOfWeek });
    for (const entry of dayEntries) {
        if (excludeId && String(entry._id) === String(excludeId)) {
            continue;
        }
        if (!overlaps(startTime, endTime, entry.startTime, entry.endTime)) {
            continue;
        }
        if (String(entry.sclassName) === String(sclassName)) {
            return { error: `Class already has a scheduled period from ${entry.startTime} to ${entry.endTime} on ${dayOfWeek}`, status: 409 };
        }
        if (resolvedTeacherId && entry.teacher && String(entry.teacher) === String(resolvedTeacherId)) {
            return { error: `Teacher is already scheduled from ${entry.startTime} to ${entry.endTime} on ${dayOfWeek}`, status: 409 };
        }
    }

    return {
        data: {
            school: schoolId,
            sclassName,
            subject,
            teacher: resolvedTeacherId || null,
            dayOfWeek,
            startTime,
            endTime,
            room: typeof room === 'string' ? room.trim() : '',
        },
    };
};

const sortSlots = (slots) => slots.sort((a, b) => {
    const dayDiff = VALID_DAYS.indexOf(a.dayOfWeek) - VALID_DAYS.indexOf(b.dayOfWeek);
    if (dayDiff !== 0) return dayDiff;
    return toMinutes(a.startTime) - toMinutes(b.startTime);
});

const populateSlots = async (slots) => {
    await Promise.all(slots.map(async (slot) => {
        await slot.populate('sclassName', 'sclassName');
        await slot.populate('subject', 'subName subCode');
        await slot.populate('teacher', 'name email');
    }));
    return sortSlots(slots);
};

const timetableCreate = async (req, res) => {
    try {
        const validated = await validateSlotPayload(req.body, req.user.schoolId);
        if (validated.error) {
            return res.status(validated.status).send({ message: validated.error });
        }
        const created = await Timetable.create({ ...validated.data, createdAt: new Date() });
        await populateSlots([created]);
        return res.status(201).send(created);
    } catch (error) {
        return res.status(500).send({ message: 'Unable to create timetable period' });
    }
};

const timetableList = async (req, res) => {
    try {
        const filter = { school: req.params.id };
        if (req.query.sclassName) filter.sclassName = req.query.sclassName;
        if (req.query.teacher) filter.teacher = req.query.teacher;
        const slots = await Timetable.find(filter);
        await populateSlots(slots);
        return res.send(slots);
    } catch (error) {
        return res.status(500).send({ message: 'Unable to load timetable' });
    }
};

const timetableByClass = async (req, res) => {
    try {
        const slots = await Timetable.find({ sclassName: req.params.id });
        await populateSlots(slots);
        return res.send(slots);
    } catch (error) {
        return res.status(500).send({ message: 'Unable to load class timetable' });
    }
};

const timetableByTeacher = async (req, res) => {
    try {
        const slots = await Timetable.find({ teacher: req.params.id });
        await populateSlots(slots);
        return res.send(slots);
    } catch (error) {
        return res.status(500).send({ message: 'Unable to load teacher timetable' });
    }
};

const timetableUpdate = async (req, res) => {
    try {
        const validated = await validateSlotPayload(req.body, req.user.schoolId, req.params.id);
        if (validated.error) {
            return res.status(validated.status).send({ message: validated.error });
        }
        const updated = await Timetable.findByIdAndUpdate(req.params.id, { $set: validated.data });
        if (!updated) {
            return res.status(404).send({ message: 'Timetable slot not found' });
        }
        await populateSlots([updated]);
        return res.send(updated);
    } catch (error) {
        return res.status(500).send({ message: 'Unable to update timetable period' });
    }
};

const timetableDelete = async (req, res) => {
    try {
        const deleted = await Timetable.findByIdAndDelete(req.params.id);
        return deleted ? res.send(deleted) : res.status(404).send({ message: 'Timetable slot not found' });
    } catch (error) {
        return res.status(500).send({ message: 'Unable to delete timetable period' });
    }
};

module.exports = {
    timetableCreate,
    timetableList,
    timetableByClass,
    timetableByTeacher,
    timetableUpdate,
    timetableDelete,
};
