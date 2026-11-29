const bcrypt = require('bcrypt');
const Student = require('../models/studentSchema.js');
const Subject = require('../models/subjectSchema.js');
const Admin = require('../models/adminSchema.js');
const Sclass = require('../models/sclassSchema.js');
const { auth, db } = require('../services/firebase');
const { deleteManagedUser, getUserProfile, saveUserProfile } = require('../services/user-profile');

const studentRegister = async (req, res) => {
    try {
        const { name, email, legacyPassword, rollNum, sclassName, adminID } = req.body || {};
        const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
        if (
            typeof name !== 'string' || !name.trim() ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) ||
            normalizedEmail !== (req.auth.email || '').toLowerCase() ||
            String(rollNum).trim() === '' || !Number.isInteger(Number(rollNum)) || Number(rollNum) < 0 ||
            typeof sclassName !== 'string' || !sclassName.trim() ||
            typeof adminID !== 'string' || !adminID.trim()
        ) {
            return res.status(400).send({ message: 'Name, matching email, roll number, school, and class are required' });
        }

        if (await getUserProfile(req.auth.uid)) {
            return res.status(409).send({ message: 'This Firebase account already has a school role' });
        }

        const [school, studentClass] = await Promise.all([
            Admin.findById(adminID),
            Sclass.findOne({ _id: sclassName, school: adminID }),
        ]);
        if (!school || !studentClass) {
            return res.status(400).send({ message: 'Please select a valid school and class' });
        }

        const existingStudent = await Student.findOne({
            rollNum: Number(rollNum),
            school: adminID,
            sclassName,
        });

        let student;
        if (existingStudent) {
            if (!existingStudent.authPending || typeof legacyPassword !== 'string' || !legacyPassword) {
                return res.status(409).send({ message: 'Roll Number already exists in this class' });
            }
            const credentialRef = db.collection('studentMigrationCredentials').doc(existingStudent._id);
            const credential = await credentialRef.get();
            if (!credential.exists || !await bcrypt.compare(legacyPassword, credential.data().passwordHash)) {
                return res.status(401).send({ message: 'Enter the previous password to link this migrated student account' });
            }

            existingStudent.authUid = req.auth.uid;
            existingStudent.email = normalizedEmail;
            existingStudent.authPending = false;
            student = await existingStudent.save();
            await credentialRef.delete();
        } else {
            student = await Student.create({
                _id: req.auth.uid,
                name: name.trim(),
                email: normalizedEmail,
                rollNum: Number(rollNum),
                sclassName,
                school: adminID,
                role: 'Student',
                authUid: req.auth.uid,
                authPending: false,
            });
        }

        await saveUserProfile(req.auth.uid, {
            role: 'Student',
            recordId: student._id,
            schoolId: adminID,
            email: normalizedEmail,
            name: student.name,
        });
        return res.status(201).send(student);
    } catch (err) {
        return res.status(500).send({ message: 'Unable to register student' });
    }
};

const adminCreateStudent = async (req, res) => {
    let authUser;
    let student;
    try {
        const { name, email, password, rollNum, sclassName } = req.body || {};
        const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
        const schoolId = req.user.schoolId;
        if (
            typeof name !== 'string' || !name.trim() ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) ||
            typeof password !== 'string' || password.length < 6 ||
            String(rollNum).trim() === '' ||
            !Number.isInteger(Number(rollNum)) || Number(rollNum) < 0 ||
            typeof sclassName !== 'string' || !sclassName.trim()
        ) {
            return res.status(400).send({ message: 'Name, email, password, roll number, and class are required' });
        }

        const studentClass = await Sclass.findOne({ _id: sclassName, school: schoolId });
        if (!studentClass) {
            return res.status(400).send({ message: 'Please select a class in your school' });
        }
        if (await Student.findOne({ rollNum: Number(rollNum), school: schoolId, sclassName })) {
            return res.status(409).send({ message: 'Roll Number already exists in this class' });
        }

        authUser = await auth.createUser({ email: normalizedEmail, password, displayName: name.trim() });
        student = await Student.create({
            _id: authUser.uid,
            authUid: authUser.uid,
            name: name.trim(),
            email: normalizedEmail,
            rollNum: Number(rollNum),
            sclassName,
            school: schoolId,
            role: 'Student',
            authPending: false,
        });
        await saveUserProfile(authUser.uid, {
            role: 'Student',
            recordId: student._id,
            schoolId,
            email: normalizedEmail,
            name: student.name,
        });
        return res.status(201).send(student);
    } catch (error) {
        if (student) {
            await Student.findByIdAndDelete(student._id);
        }
        if (authUser) {
            try {
                await auth.deleteUser(authUser.uid);
            } catch (cleanupError) {
                console.error('Unable to remove incomplete Firebase student account:', cleanupError.message);
            }
        }
        const status = error.code === 'auth/email-already-exists' ? 409 :
            error.code === 'auth/invalid-password' ? 400 : 500;
        return res.status(status).send({
            message: status === 409
                ? 'Email already exists'
                : status === 400
                    ? 'Password must be at least 6 characters'
                    : 'Unable to create student account',
        });
    }
};

const getStudents = async (req, res) => {
    try {
        let students = await Student.find({ school: req.params.id }).populate("sclassName", "sclassName");
        if (students.length > 0) {
            let modifiedStudents = students.map((student) => {
                return { ...student._doc, password: undefined };
            });
            res.send(modifiedStudents);
        } else {
            res.send({ message: "No students found" });
        }
    } catch (err) {
        res.status(500).json(err);
    }
};

const getStudentDetail = async (req, res) => {
    try {
        let student = await Student.findById(req.params.id)
            .populate("school", "schoolName")
            .populate("sclassName", "sclassName")
            .populate("examResult.subName", "subName")
            .populate("attendance.subName", "subName sessions");
        if (student) {
            student.password = undefined;
            res.send(student);
        }
        else {
            res.send({ message: "No student found" });
        }
    } catch (err) {
        res.status(500).json(err);
    }
}

const deleteStudent = async (req, res) => {
    try {
        const student = await Student.findById(req.params.id);
        if (!student) {
            return res.status(404).send({ message: 'Student not found' });
        }
        await deleteManagedUser(student.authUid);
        const result = await Student.findByIdAndDelete(req.params.id);
        return res.send(result);
    } catch (error) {
        return res.status(500).send({ message: 'Unable to delete student' });
    }
}

const deleteStudents = async (req, res) => {
    try {
        const students = await Student.find({ school: req.params.id });
        if (students.length === 0) {
            return res.send({ message: "No students found to delete" });
        }
        await Promise.all(students.map((student) => deleteManagedUser(student.authUid)));
        const result = await Student.deleteMany({ school: req.params.id });
        if (result.deletedCount === 0) {
            return res.send({ message: "No students found to delete" });
        } else {
            return res.send(result);
        }
    } catch (error) {
        return res.status(500).send({ message: 'Unable to delete students' });
    }
}

const deleteStudentsByClass = async (req, res) => {
    try {
        const students = await Student.find({ sclassName: req.params.id });
        if (students.length === 0) {
            return res.send({ message: "No students found to delete" });
        }
        await Promise.all(students.map((student) => deleteManagedUser(student.authUid)));
        const result = await Student.deleteMany({ sclassName: req.params.id });
        if (result.deletedCount === 0) {
            return res.send({ message: "No students found to delete" });
        } else {
            return res.send(result);
        }
    } catch (error) {
        return res.status(500).send({ message: 'Unable to delete class students' });
    }
}

const updateStudent = async (req, res) => {
    try {
        const fields = { ...req.body };
        delete fields.password;
        delete fields.email;
        delete fields.role;
        delete fields.school;
        let result = await Student.findByIdAndUpdate(req.params.id,
            { $set: fields },
            { new: true })

        if (!result) {
            return res.status(404).send({ message: 'Student not found' });
        }
        res.send(result)
    } catch (error) {
        res.status(500).json(error);
    }
}

const updateExamResult = async (req, res) => {
    const { subName, marksObtained } = req.body;

    try {
        const student = await Student.findById(req.params.id);

        if (!student) {
            return res.send({ message: 'Student not found' });
        }

        const existingResult = student.examResult.find(
            (result) => result.subName.toString() === subName
        );

        if (existingResult) {
            existingResult.marksObtained = marksObtained;
        } else {
            student.examResult.push({ subName, marksObtained });
        }

        const result = await student.save();
        return res.send(result);
    } catch (error) {
        res.status(500).json(error);
    }
};

const studentAttendance = async (req, res) => {
    const { subName, status, date } = req.body;

    try {
        const student = await Student.findById(req.params.id);

        if (!student) {
            return res.send({ message: 'Student not found' });
        }

        const subject = await Subject.findById(subName);

        const existingAttendance = student.attendance.find(
            (a) =>
                a.date.toDateString() === new Date(date).toDateString() &&
                a.subName.toString() === subName
        );

        if (existingAttendance) {
            existingAttendance.status = status;
        } else {
            // Check if the student has already attended the maximum number of sessions
            const attendedSessions = student.attendance.filter(
                (a) => a.subName.toString() === subName
            ).length;

            if (attendedSessions >= subject.sessions) {
                return res.send({ message: 'Maximum attendance limit reached' });
            }

            student.attendance.push({ date, status, subName });
        }

        const result = await student.save();
        return res.send(result);
    } catch (error) {
        res.status(500).json(error);
    }
};

const clearAllStudentsAttendanceBySubject = async (req, res) => {
    const subName = req.params.id;

    try {
        const result = await Student.updateMany(
            { 'attendance.subName': subName },
            { $pull: { attendance: { subName } } }
        );
        return res.send(result);
    } catch (error) {
        res.status(500).json(error);
    }
};

const clearAllStudentsAttendance = async (req, res) => {
    const schoolId = req.params.id

    try {
        const result = await Student.updateMany(
            { school: schoolId },
            { $set: { attendance: [] } }
        );

        return res.send(result);
    } catch (error) {
        res.status(500).json(error);
    }
};

const removeStudentAttendanceBySubject = async (req, res) => {
    const studentId = req.params.id;
    const subName = req.body.subId

    try {
        const result = await Student.updateOne(
            { _id: studentId },
            { $pull: { attendance: { subName: subName } } }
        );

        return res.send(result);
    } catch (error) {
        res.status(500).json(error);
    }
};


const removeStudentAttendance = async (req, res) => {
    const studentId = req.params.id;

    try {
        const result = await Student.updateOne(
            { _id: studentId },
            { $set: { attendance: [] } }
        );

        return res.send(result);
    } catch (error) {
        res.status(500).json(error);
    }
};


module.exports = {
    studentRegister,
    adminCreateStudent,
    getStudents,
    getStudentDetail,
    deleteStudents,
    deleteStudent,
    updateStudent,
    studentAttendance,
    deleteStudentsByClass,
    updateExamResult,

    clearAllStudentsAttendanceBySubject,
    clearAllStudentsAttendance,
    removeStudentAttendanceBySubject,
    removeStudentAttendance,
};