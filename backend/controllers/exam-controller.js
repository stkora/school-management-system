const Exam = require('../models/examSchema.js');
const Sclass = require('../models/sclassSchema.js');
const Subject = require('../models/subjectSchema.js');
const Student = require('../models/studentSchema.js');

const letterGradeFor = (percentage, passingPercentage) => {
    if (percentage >= 90) return { grade: 'A+', gpa: 4.0, remark: 'Outstanding' };
    if (percentage >= 80) return { grade: 'A', gpa: 3.7, remark: 'Excellent' };
    if (percentage >= 70) return { grade: 'B+', gpa: 3.3, remark: 'Very Good' };
    if (percentage >= 60) return { grade: 'B', gpa: 3.0, remark: 'Good' };
    if (percentage >= 50) return { grade: 'C', gpa: 2.3, remark: 'Satisfactory' };
    if (percentage >= passingPercentage) return { grade: 'D', gpa: 1.5, remark: 'Pass' };
    return { grade: 'F', gpa: 0.0, remark: 'Needs Improvement' };
};

const populateExams = async (exams) => {
    await Promise.all(exams.map(async (exam) => {
        await exam.populate('sclassName', 'sclassName');
        await exam.populate('subject', 'subName subCode');
    }));
    return exams.sort((a, b) => new Date(a.examDate) - new Date(b.examDate));
};

const examCreate = async (req, res) => {
    try {
        const { examName, sclassName, subject, examDate, startTime, endTime, room, maxMarks, passingMarks, instructions } = req.body || {};
        const schoolId = req.user.schoolId;

        if (!examName || !examName.trim() || !sclassName || !subject || !examDate) {
            return res.status(400).send({ message: 'Exam name, class, subject, and date are required' });
        }

        const parsedMax = maxMarks !== undefined && maxMarks !== '' ? Number(maxMarks) : 100;
        const parsedPass = passingMarks !== undefined && passingMarks !== '' ? Number(passingMarks) : Math.round(parsedMax * 0.35);
        if (!Number.isFinite(parsedMax) || parsedMax <= 0 || !Number.isFinite(parsedPass) || parsedPass < 0 || parsedPass > parsedMax) {
            return res.status(400).send({ message: 'Passing marks must be between 0 and max marks' });
        }

        const [studentClass, subjectDoc] = await Promise.all([
            Sclass.findOne({ _id: sclassName, school: schoolId }),
            Subject.findOne({ _id: subject, school: schoolId }),
        ]);
        if (!studentClass || !subjectDoc || String(subjectDoc.sclassName) !== String(sclassName)) {
            return res.status(400).send({ message: 'Selected subject does not belong to the selected class' });
        }

        const created = await Exam.create({
            school: schoolId,
            examName: examName.trim(),
            sclassName,
            subject,
            examDate: new Date(examDate),
            startTime: typeof startTime === 'string' ? startTime.trim() : '09:00',
            endTime: typeof endTime === 'string' ? endTime.trim() : '11:00',
            room: typeof room === 'string' ? room.trim() : '',
            maxMarks: parsedMax,
            passingMarks: parsedPass,
            instructions: typeof instructions === 'string' ? instructions.trim() : '',
            createdAt: new Date(),
        });

        await populateExams([created]);
        return res.status(201).send(created);
    } catch (error) {
        return res.status(500).send({ message: 'Unable to schedule exam' });
    }
};

const examList = async (req, res) => {
    try {
        const filter = { school: req.params.id };
        if (req.query.sclassName) filter.sclassName = req.query.sclassName;
        const exams = await Exam.find(filter);
        await populateExams(exams);
        return res.send(exams);
    } catch (error) {
        return res.status(500).send({ message: 'Unable to load exam schedules' });
    }
};

const examByClass = async (req, res) => {
    try {
        const exams = await Exam.find({ sclassName: req.params.id });
        await populateExams(exams);
        return res.send(exams);
    } catch (error) {
        return res.status(500).send({ message: 'Unable to load class exam schedule' });
    }
};

const examUpdate = async (req, res) => {
    try {
        const updates = { ...req.body };
        delete updates.school;
        if (updates.examDate) updates.examDate = new Date(updates.examDate);
        if (updates.maxMarks !== undefined) updates.maxMarks = Number(updates.maxMarks);
        if (updates.passingMarks !== undefined) updates.passingMarks = Number(updates.passingMarks);

        const updated = await Exam.findByIdAndUpdate(req.params.id, { $set: updates });
        if (!updated) {
            return res.status(404).send({ message: 'Exam schedule not found' });
        }
        await populateExams([updated]);
        return res.send(updated);
    } catch (error) {
        return res.status(500).send({ message: 'Unable to update exam schedule' });
    }
};

const examDelete = async (req, res) => {
    try {
        const deleted = await Exam.findByIdAndDelete(req.params.id);
        return deleted ? res.send(deleted) : res.status(404).send({ message: 'Exam schedule not found' });
    } catch (error) {
        return res.status(500).send({ message: 'Unable to delete exam schedule' });
    }
};

const getReportCard = async (req, res) => {
    try {
        const student = await Student.findById(req.params.id)
            .populate('school', 'schoolName')
            .populate('sclassName', 'sclassName')
            .populate('examResult.subName', 'subName subCode sessions')
            .populate('attendance.subName', 'subName');

        if (!student) {
            return res.status(404).send({ message: 'Student not found' });
        }

        const classId = student.sclassName?._id || student.sclassName;
        const [classSubjects, classExams, classmates] = await Promise.all([
            Subject.find({ sclassName: classId }),
            Exam.find({ sclassName: classId }),
            Student.find({ sclassName: classId }),
        ]);

        const examLimitsBySubject = {};
        classExams.forEach((exam) => {
            examLimitsBySubject[String(exam.subject)] = {
                maxMarks: Number(exam.maxMarks || 100),
                passingMarks: Number(exam.passingMarks || 35),
                examName: exam.examName,
            };
        });

        const resultMap = new Map();
        (student.examResult || []).forEach((item) => {
            if (item.subName) {
                const subId = typeof item.subName === 'object' ? String(item.subName._id) : String(item.subName);
                resultMap.set(subId, {
                    subId,
                    subName: typeof item.subName === 'object' ? item.subName.subName : 'Subject',
                    subCode: typeof item.subName === 'object' ? item.subName.subCode || '' : '',
                    marksObtained: Number(item.marksObtained || 0),
                });
            }
        });

        const rows = classSubjects.map((sub) => {
            const subId = String(sub._id);
            const limits = examLimitsBySubject[subId] || { maxMarks: 100, passingMarks: 35, examName: 'Term Assessment' };
            const recorded = resultMap.get(subId);
            const marksObtained = recorded ? recorded.marksObtained : null;
            const percentage = marksObtained !== null && limits.maxMarks > 0
                ? Number(((marksObtained / limits.maxMarks) * 100).toFixed(1))
                : null;
            const passingPct = (limits.passingMarks / limits.maxMarks) * 100;
            const gradeInfo = percentage !== null
                ? letterGradeFor(percentage, passingPct)
                : { grade: '-', gpa: null, remark: 'Not Graded' };

            return {
                subId,
                subName: sub.subName,
                subCode: sub.subCode,
                examName: limits.examName,
                marksObtained,
                maxMarks: limits.maxMarks,
                passingMarks: limits.passingMarks,
                percentage,
                grade: gradeInfo.grade,
                gpa: gradeInfo.gpa,
                remark: gradeInfo.remark,
                passed: marksObtained !== null ? marksObtained >= limits.passingMarks : null,
            };
        });

        // Include any graded subject not in current classSubjects list
        resultMap.forEach((entry, subId) => {
            if (!rows.some((row) => row.subId === subId)) {
                const percentage = Number(Math.min(100, entry.marksObtained).toFixed(1));
                const gradeInfo = letterGradeFor(percentage, 35);
                rows.push({
                    subId,
                    subName: entry.subName,
                    subCode: entry.subCode,
                    examName: 'Term Assessment',
                    marksObtained: entry.marksObtained,
                    maxMarks: 100,
                    passingMarks: 35,
                    percentage,
                    grade: gradeInfo.grade,
                    gpa: gradeInfo.gpa,
                    remark: gradeInfo.remark,
                    passed: entry.marksObtained >= 35,
                });
            }
        });

        const gradedRows = rows.filter((row) => row.marksObtained !== null);
        const totalObtained = gradedRows.reduce((sum, row) => sum + row.marksObtained, 0);
        const totalMax = gradedRows.reduce((sum, row) => sum + row.maxMarks, 0);
        const overallPercentage = totalMax > 0 ? Number(((totalObtained / totalMax) * 100).toFixed(2)) : 0;
        const gpa = gradedRows.length
            ? Number((gradedRows.reduce((sum, row) => sum + row.gpa, 0) / gradedRows.length).toFixed(2))
            : 0;
        const overallGrade = gradedRows.length
            ? letterGradeFor(overallPercentage, 35)
            : { grade: '-', gpa: 0, remark: 'Pending Grades' };

        const totalsByStudent = classmates.map((mate) => ({
            id: String(mate._id),
            total: (mate.examResult || []).reduce((sum, r) => sum + Number(r.marksObtained || 0), 0),
        })).sort((a, b) => b.total - a.total);
        const rankIndex = totalsByStudent.findIndex((item) => item.id === String(student._id));

        const attendanceRecords = student.attendance || [];
        const presentCount = attendanceRecords.filter((a) => a.status === 'Present').length;
        const attendancePercentage = attendanceRecords.length
            ? Number(((presentCount / attendanceRecords.length) * 100).toFixed(1))
            : 0;

        return res.send({
            student: {
                _id: student._id,
                name: student.name,
                rollNum: student.rollNum,
                email: student.email,
                sclassName: student.sclassName,
                school: student.school,
            },
            subjects: rows,
            summary: {
                gradedCount: gradedRows.length,
                totalSubjects: rows.length,
                totalObtained,
                totalMax,
                overallPercentage,
                overallGrade: overallGrade.grade,
                remark: overallGrade.remark,
                gpa,
                passedAll: gradedRows.length > 0 && gradedRows.every((row) => row.passed),
                classRank: rankIndex >= 0 && gradedRows.length > 0 ? rankIndex + 1 : null,
                classSize: classmates.length,
                attendancePercentage,
            },
        });
    } catch (error) {
        return res.status(500).send({ message: 'Unable to generate report card' });
    }
};

module.exports = {
    examCreate,
    examList,
    examByClass,
    examUpdate,
    examDelete,
    getReportCard,
};
