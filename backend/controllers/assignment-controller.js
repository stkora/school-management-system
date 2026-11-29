const Assignment = require('../models/assignmentSchema.js');
const Submission = require('../models/submissionSchema.js');
const Sclass = require('../models/sclassSchema.js');
const Subject = require('../models/subjectSchema.js');
const Student = require('../models/studentSchema.js');

const populateAssignments = async (items) => {
    await Promise.all(items.map(async (item) => {
        await item.populate('sclassName', 'sclassName');
        await item.populate('subject', 'subName subCode');
        await item.populate('teacher', 'name');
    }));
    return items.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
};

const assignmentCreate = async (req, res) => {
    try {
        const { title, description, sclassName, subject, dueDate, maxMarks } = req.body || {};
        const schoolId = req.user.schoolId;
        if (!title || !title.trim() || !description || !description.trim() || !sclassName || !subject || !dueDate) {
            return res.status(400).send({ message: 'Title, description, class, subject, and due date are required' });
        }

        const parsedMarks = maxMarks !== undefined && maxMarks !== '' ? Number(maxMarks) : 100;
        if (!Number.isFinite(parsedMarks) || parsedMarks <= 0) {
            return res.status(400).send({ message: 'Maximum marks must be greater than zero' });
        }

        const [studentClass, subjectDoc] = await Promise.all([
            Sclass.findOne({ _id: sclassName, school: schoolId }),
            Subject.findOne({ _id: subject, school: schoolId }),
        ]);
        if (!studentClass || !subjectDoc || String(subjectDoc.sclassName) !== String(sclassName)) {
            return res.status(400).send({ message: 'Please select a valid class and subject' });
        }

        const teacherId = req.user.role === 'Teacher'
            ? req.user.recordId
            : (subjectDoc.teacher ? String(subjectDoc.teacher) : null);

        const created = await Assignment.create({
            school: schoolId,
            sclassName,
            subject,
            teacher: teacherId,
            title: title.trim(),
            description: description.trim(),
            dueDate: new Date(dueDate),
            maxMarks: parsedMarks,
            createdAt: new Date(),
        });

        await populateAssignments([created]);
        return res.status(201).send(created);
    } catch (error) {
        return res.status(500).send({ message: 'Unable to create assignment' });
    }
};

const assignmentList = async (req, res) => {
    try {
        const filter = { school: req.params.id };
        if (req.query.sclassName) filter.sclassName = req.query.sclassName;
        if (req.query.subject) filter.subject = req.query.subject;
        if (req.query.teacher) filter.teacher = req.query.teacher;

        const assignments = await Assignment.find(filter);
        await populateAssignments(assignments);

        const submissions = await Submission.find({ school: req.params.id });
        const countByAssignment = submissions.reduce((acc, sub) => {
            const key = String(sub.assignment);
            acc[key] = (acc[key] || 0) + 1;
            return acc;
        }, {});

        const enriched = assignments.map((item) => ({
            ...item.toObject(),
            submissionCount: countByAssignment[String(item._id)] || 0,
        }));
        return res.send(enriched);
    } catch (error) {
        return res.status(500).send({ message: 'Unable to load assignments' });
    }
};

const assignmentByClass = async (req, res) => {
    try {
        const assignments = await Assignment.find({ sclassName: req.params.id });
        await populateAssignments(assignments);

        const submissions = await Submission.find({ sclassName: req.params.id });
        const mySubmissions = {};
        const counts = {};

        submissions.forEach((sub) => {
            const key = String(sub.assignment);
            counts[key] = (counts[key] || 0) + 1;
            if (req.user.role === 'Student' && String(sub.student) === String(req.user.recordId)) {
                mySubmissions[key] = sub.toObject();
            }
        });

        const enriched = assignments.map((item) => ({
            ...item.toObject(),
            submissionCount: counts[String(item._id)] || 0,
            mySubmission: mySubmissions[String(item._id)] || null,
        }));
        return res.send(enriched);
    } catch (error) {
        return res.status(500).send({ message: 'Unable to load class assignments' });
    }
};

const assignmentSubmit = async (req, res) => {
    try {
        const assignment = await Assignment.findById(req.params.id);
        if (!assignment) {
            return res.status(404).send({ message: 'Assignment not found' });
        }

        const student = await Student.findById(req.user.recordId);
        if (!student || String(student.sclassName) !== String(assignment.sclassName)) {
            return res.status(403).send({ message: 'This assignment is not assigned to your class' });
        }

        const { content, attachmentUrl } = req.body || {};
        if (!content || !content.trim()) {
            return res.status(400).send({ message: 'Please enter your submission response or notes' });
        }

        const existing = await Submission.findOne({
            assignment: assignment._id,
            student: student._id,
        });

        if (existing) {
            existing.content = content.trim();
            existing.attachmentUrl = typeof attachmentUrl === 'string' ? attachmentUrl.trim() : '';
            existing.submittedAt = new Date();
            if (existing.status !== 'Graded') {
                existing.status = 'Submitted';
            }
            await existing.save();
            return res.send(existing);
        }

        const submission = await Submission.create({
            school: assignment.school,
            assignment: assignment._id,
            student: student._id,
            sclassName: assignment.sclassName,
            content: content.trim(),
            attachmentUrl: typeof attachmentUrl === 'string' ? attachmentUrl.trim() : '',
            status: 'Submitted',
            marks: null,
            feedback: '',
            submittedAt: new Date(),
        });
        return res.status(201).send(submission);
    } catch (error) {
        return res.status(500).send({ message: 'Unable to submit assignment' });
    }
};

const assignmentSubmissions = async (req, res) => {
    try {
        const assignment = await Assignment.findById(req.params.id);
        if (!assignment) {
            return res.status(404).send({ message: 'Assignment not found' });
        }
        const [submissions, classStudents] = await Promise.all([
            Submission.find({ assignment: assignment._id }),
            Student.find({ sclassName: assignment.sclassName }),
        ]);

        await Promise.all(submissions.map((sub) => sub.populate('student', 'name rollNum email')));
        submissions.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));

        return res.send({
            assignment,
            totalStudents: classStudents.length,
            submissions,
        });
    } catch (error) {
        return res.status(500).send({ message: 'Unable to load submissions' });
    }
};

const submissionGrade = async (req, res) => {
    try {
        const submission = await Submission.findById(req.params.id);
        if (!submission) {
            return res.status(404).send({ message: 'Submission not found' });
        }
        const assignment = await Assignment.findById(submission.assignment);
        const maxMarks = assignment ? Number(assignment.maxMarks || 100) : 100;
        const parsedMarks = Number(req.body?.marks);

        if (!Number.isFinite(parsedMarks) || parsedMarks < 0 || parsedMarks > maxMarks) {
            return res.status(400).send({ message: `Marks must be between 0 and ${maxMarks}` });
        }

        submission.marks = parsedMarks;
        submission.feedback = typeof req.body?.feedback === 'string' ? req.body.feedback.trim() : '';
        submission.status = 'Graded';
        submission.gradedAt = new Date();
        await submission.save();
        await submission.populate('student', 'name rollNum email');
        return res.send(submission);
    } catch (error) {
        return res.status(500).send({ message: 'Unable to grade submission' });
    }
};

const studentSubmissions = async (req, res) => {
    try {
        const submissions = await Submission.find({ student: req.params.id });
        await Promise.all(submissions.map((sub) => sub.populate('assignment', 'title dueDate maxMarks')));
        return res.send(submissions);
    } catch (error) {
        return res.status(500).send({ message: 'Unable to load student submissions' });
    }
};

const assignmentDelete = async (req, res) => {
    try {
        const deleted = await Assignment.findByIdAndDelete(req.params.id);
        if (!deleted) {
            return res.status(404).send({ message: 'Assignment not found' });
        }
        await Submission.deleteMany({ assignment: req.params.id });
        return res.send(deleted);
    } catch (error) {
        return res.status(500).send({ message: 'Unable to delete assignment' });
    }
};

module.exports = {
    assignmentCreate,
    assignmentList,
    assignmentByClass,
    assignmentSubmit,
    assignmentSubmissions,
    submissionGrade,
    studentSubmissions,
    assignmentDelete,
};
