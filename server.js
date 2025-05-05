const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const multer = require("multer");
const fs = require("fs");

const app = express();
const PORT = 3000;

const mongoURI =
  "mongodb+srv://fbmuser:fbmuser@cluster0.ml0ghqj.mongodb.net/framesByMaheshDB?retryWrites=true&w=majority&appName=Cluster0";

mongoose
  .connect(mongoURI, {})
  .then(() => console.log("MongoDB Connected successfully!"))
  .catch((err) => console.error("MongoDB Connection Error:", err));

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, "images/uploads");
    // Create the directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Create unique filename with original extension
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, "portfolio-" + uniqueSuffix + ext);
  },
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    // Accept only image files
    if (!file.originalname.match(/\.(jpg|jpeg|png|gif)$/)) {
      return cb(new Error("Only image files are allowed!"), false);
    }
    cb(null, true);
  },
});

// Schemas
const enquirySchema = new mongoose.Schema({
  name: { type: String, required: [true, "Your name is required"] },
  email: {
    type: String,
    required: [true, "Your email is required"],
    lowercase: true,
    trim: true,
  },
  mobile: { type: String, required: [true, "Your phone number is required"] },
  enquiry_type: {
    type: String,
    required: [true, "Please select an enquiry type"],
  },
  child_dob: { type: Date },
  child_weight_kg: { type: Number },
  gender: { type: String },
  address: { type: String },
  allergies: { type: String },
  preferred_package: { type: String },
  // Update to support date ranges
  shoot_date: { type: Date }, // Keep for backward compatibility
  shoot_date_start: { type: Date },
  shoot_date_end: { type: Date },
  submissionDate: { type: Date, default: Date.now },
});

const imageSchema = new mongoose.Schema({
  path: { type: String, required: true },
  alt: { type: String, default: "Portfolio Image" },
  order: { type: Number, default: 0 },
  active: { type: Boolean, default: true },
  uploadDate: { type: Date, default: Date.now },
});

// Booking schema - updated to support date ranges
const bookingSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  mobile: { type: String, required: true },
  enquiry_type: { type: String, required: true },
  child_dob: { type: Date },
  child_weight_kg: { type: Number },
  gender: { type: String },
  address: { type: String },
  allergies: { type: String },
  preferred_package: { type: String },
  // Update to support date ranges
  shoot_date: { type: Date }, // Keep for backward compatibility
  shoot_date_start: { type: Date },
  shoot_date_end: { type: Date },
  status: { type: String, default: "Confirmed" },
  payment_status: { type: String, default: "Pending" },
  notes: { type: String },
  original_enquiry_id: { type: mongoose.Schema.Types.ObjectId, ref: "Enquiry" },
  created_at: { type: Date, default: Date.now },
});

// Blocked dates schema
const blockedDateSchema = new mongoose.Schema({
  start_date: { type: Date, required: true },
  end_date: { type: Date, required: true },
  reason: { type: String, default: "Blocked by admin" },
  created_at: { type: Date, default: Date.now },
});

// Models
const Enquiry = mongoose.model("Enquiry", enquirySchema);
const Image = mongoose.model("Image", imageSchema);
const Booking = mongoose.model("Booking", bookingSchema);
const BlockedDate = mongoose.model("BlockedDate", blockedDateSchema);

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use("/css", express.static(path.join(__dirname, "css")));
app.use("/images", express.static(path.join(__dirname, "images")));
app.use(express.static(path.join(__dirname)));

// Routes
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "framesbymahesh.html"));
});

app.get("/framesbymaheshform.html", (req, res) => {
  res.sendFile(path.join(__dirname, "framesbymaheshform.html"));
});

app.get("/adminpage.html", (req, res) => {
  res.sendFile(path.join(__dirname, "adminpage.html"));
});

// API Endpoints
// Get all enquiries
app.get("/api/enquiries", async (req, res) => {
  try {
    const enquiries = await Enquiry.find().sort({ submissionDate: -1 });
    res.json(enquiries);
  } catch (error) {
    console.error("Error fetching enquiries:", error);
    res.status(500).json({ error: "Failed to fetch enquiries" });
  }
});

// Get all bookings
app.get("/api/bookings", async (req, res) => {
  try {
    const bookings = await Booking.find().sort({ created_at: -1 });
    res.json(bookings);
  } catch (error) {
    console.error("Error fetching bookings:", error);
    res.status(500).json({ error: "Failed to fetch bookings" });
  }
});

// Get all blocked dates
app.get("/api/blocked-dates", async (req, res) => {
  try {
    const blockedDates = await BlockedDate.find().sort({ start_date: 1 });
    res.json(blockedDates);
  } catch (error) {
    console.error("Error fetching blocked dates:", error);
    res.status(500).json({ error: "Failed to fetch blocked dates" });
  }
});

// Get booked dates - updated to handle date ranges and blocked dates
app.get("/api/booked-dates", async (req, res) => {
  try {
    // Get all bookings with date information
    const bookings = await Booking.find({
      $or: [
        { shoot_date: { $exists: true, $ne: null } },
        { shoot_date_start: { $exists: true, $ne: null } },
      ],
    });

    // Get all blocked dates
    const blockedDates = await BlockedDate.find();

    // Array to store all booked dates
    const bookedDates = [];

    // Process each booking
    bookings.forEach((booking) => {
      // If it has a date range
      if (booking.shoot_date_start && booking.shoot_date_end) {
        // Generate all dates in the range
        const start = new Date(booking.shoot_date_start);
        const end = new Date(booking.shoot_date_end);

        // Set time to beginning of day for consistent comparison
        start.setHours(0, 0, 0, 0);
        end.setHours(0, 0, 0, 0);

        // Loop through each day in the range
        for (
          let day = new Date(start);
          day <= end;
          day.setDate(day.getDate() + 1)
        ) {
          bookedDates.push(new Date(day).toISOString().split("T")[0]);
        }
      }
      // If it has only the legacy single date
      else if (booking.shoot_date) {
        const date = new Date(booking.shoot_date);
        bookedDates.push(date.toISOString().split("T")[0]);
      }
    });

    // Process each blocked date range
    blockedDates.forEach((blockedDate) => {
      const start = new Date(blockedDate.start_date);
      const end = new Date(blockedDate.end_date);

      // Set time to beginning of day for consistent comparison
      start.setHours(0, 0, 0, 0);
      end.setHours(0, 0, 0, 0);

      // Loop through each day in the range
      for (
        let day = new Date(start);
        day <= end;
        day.setDate(day.getDate() + 1)
      ) {
        bookedDates.push(new Date(day).toISOString().split("T")[0]);
      }
    });

    // Remove duplicates
    const uniqueBookedDates = [...new Set(bookedDates)];

    res.json(uniqueBookedDates);
  } catch (error) {
    console.error("Error fetching booked dates:", error);
    res.status(500).json({ error: "Failed to fetch booked dates" });
  }
});

// Get all images
app.get("/api/images", async (req, res) => {
  try {
    const images = await Image.find({ active: true }).sort({ order: 1 });
    res.json(images);
  } catch (error) {
    console.error("Error fetching images:", error);
    res.status(500).json({ error: "Failed to fetch images" });
  }
});

// Upload image
app.post("/api/upload-image", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    // Create relative path for database storage
    const relativePath = "/images/uploads/" + req.file.filename;

    // Create new image document
    const newImage = new Image({
      path: relativePath,
      alt: req.body.alt || "Portfolio Image",
      order: req.body.order || 0,
    });

    await newImage.save();
    res.json({
      success: true,
      message: "Image uploaded successfully",
      image: newImage,
    });
  } catch (error) {
    console.error("Error uploading image:", error);
    res.status(500).json({ error: "Failed to upload image" });
  }
});

// Delete image
app.delete("/api/images/:id", async (req, res) => {
  try {
    const image = await Image.findById(req.params.id);

    if (!image) {
      return res.status(404).json({ error: "Image not found" });
    }

    // Delete the image file from the filesystem
    const imagePath = path.join(__dirname, image.path);
    if (fs.existsSync(imagePath)) {
      fs.unlinkSync(imagePath);
    }

    // Delete the image document from the database
    await Image.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: "Image deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting image:", error);
    res.status(500).json({ error: "Failed to delete image" });
  }
});

// Convert enquiry to booking and delete the enquiry - updated for date ranges
app.post("/api/convert-to-booking/:id", async (req, res) => {
  try {
    const enquiry = await Enquiry.findById(req.params.id);

    if (!enquiry) {
      return res.status(404).json({ error: "Enquiry not found" });
    }

    // Create new booking from enquiry data
    const newBooking = new Booking({
      name: enquiry.name,
      email: enquiry.email,
      mobile: enquiry.mobile,
      enquiry_type: enquiry.enquiry_type,
      child_dob: enquiry.child_dob,
      child_weight_kg: enquiry.child_weight_kg,
      gender: enquiry.gender,
      address: enquiry.address,
      allergies: enquiry.allergies,
      preferred_package: enquiry.preferred_package,
      // Handle date ranges
      shoot_date: enquiry.shoot_date, // For backward compatibility
      shoot_date_start: enquiry.shoot_date_start || enquiry.shoot_date,
      shoot_date_end: enquiry.shoot_date_end || enquiry.shoot_date,
      original_enquiry_id: enquiry._id,
    });

    // Save the new booking
    const savedBooking = await newBooking.save();

    // Delete the original enquiry
    await Enquiry.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: "Enquiry converted to booking and original enquiry deleted",
      booking: savedBooking,
    });
  } catch (error) {
    console.error("Error converting enquiry to booking:", error);
    res.status(500).json({ error: "Failed to convert enquiry to booking" });
  }
});

// Update enquiry - updated for date ranges
app.put("/api/enquiries/:id", async (req, res) => {
  try {
    const enquiryId = req.params.id;
    const updateData = req.body;

    // Convert date strings to Date objects
    if (updateData.child_dob) {
      // Parse the date string and create a new Date object
      const [year, month, day] = updateData.child_dob.split("-").map(Number);
      updateData.child_dob = new Date(year, month - 1, day, 12, 0, 0);
    }

    // Handle date ranges
    if (updateData.shoot_date_start) {
      const [year, month, day] = updateData.shoot_date_start
        .split("-")
        .map(Number);
      updateData.shoot_date_start = new Date(year, month - 1, day, 12, 0, 0);
    }

    if (updateData.shoot_date_end) {
      const [year, month, day] = updateData.shoot_date_end
        .split("-")
        .map(Number);
      updateData.shoot_date_end = new Date(year, month - 1, day, 12, 0, 0);
    }

    // For backward compatibility
    if (updateData.shoot_date) {
      const [year, month, day] = updateData.shoot_date.split("-").map(Number);
      updateData.shoot_date = new Date(year, month - 1, day, 12, 0, 0);
    }

    const updatedEnquiry = await Enquiry.findByIdAndUpdate(
      enquiryId,
      updateData,
      { new: true, runValidators: true }
    );

    if (!updatedEnquiry) {
      return res.status(404).json({ error: "Enquiry not found" });
    }

    res.json({
      success: true,
      message: "Enquiry updated successfully",
      enquiry: updatedEnquiry,
    });
  } catch (error) {
    console.error("Error updating enquiry:", error);
    res.status(500).json({ error: "Failed to update enquiry" });
  }
});

// Delete enquiry
app.delete("/api/enquiries/:id", async (req, res) => {
  try {
    const enquiry = await Enquiry.findById(req.params.id);

    if (!enquiry) {
      return res.status(404).json({ error: "Enquiry not found" });
    }

    // Delete the enquiry
    await Enquiry.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: "Enquiry deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting enquiry:", error);
    res.status(500).json({ error: "Failed to delete enquiry" });
  }
});

app.post("/submit-enquiry", async (req, res) => {
  console.log("Received basic enquiry submission:");
  console.log(req.body);

  try {
    const newEnquiry = new Enquiry({
      name: req.body.name,
      email: req.body.email,
      mobile: req.body.mobile,
      enquiry_type: req.body.enquiry_type,
    });

    const savedEnquiry = await newEnquiry.save();
    console.log("Basic enquiry saved successfully:", savedEnquiry._id);

    res.sendFile(path.join(__dirname, "success.html"));
  } catch (error) {
    console.error("Error saving enquiry:", error.message);

    if (error.name === "ValidationError") {
      const errorMessages = Object.values(error.errors)
        .map((el) => el.message)
        .join(", ");
      console.error("Validation Errors:", errorMessages);
      res.status(400).sendFile(path.join(__dirname, "error.html"));
    } else {
      res.status(500).sendFile(path.join(__dirname, "error.html"));
    }
  }
});

// Update booking - updated for date ranges
app.put("/api/bookings/:id", async (req, res) => {
  try {
    const bookingId = req.params.id;
    const updateData = req.body;

    // Convert date strings to Date objects
    if (updateData.child_dob) {
      const [year, month, day] = updateData.child_dob.split("-").map(Number);
      updateData.child_dob = new Date(year, month - 1, day, 12, 0, 0);
    }

    // Handle date ranges
    if (updateData.shoot_date_start) {
      const [year, month, day] = updateData.shoot_date_start
        .split("-")
        .map(Number);
      updateData.shoot_date_start = new Date(year, month - 1, day, 12, 0, 0);
    }

    if (updateData.shoot_date_end) {
      const [year, month, day] = updateData.shoot_date_end
        .split("-")
        .map(Number);
      updateData.shoot_date_end = new Date(year, month - 1, day, 12, 0, 0);
    }

    // For backward compatibility
    if (updateData.shoot_date) {
      const [year, month, day] = updateData.shoot_date.split("-").map(Number);
      updateData.shoot_date = new Date(year, month - 1, day, 12, 0, 0);
    }

    const updatedBooking = await Booking.findByIdAndUpdate(
      bookingId,
      updateData,
      { new: true, runValidators: true }
    );

    if (!updatedBooking) {
      return res.status(404).json({ error: "Booking not found" });
    }

    res.json({
      success: true,
      message: "Booking updated successfully",
      booking: updatedBooking,
    });
  } catch (error) {
    console.error("Error updating booking:", error);
    res.status(500).json({ error: "Failed to update booking" });
  }
});

// Delete booking
app.delete("/api/bookings/:id", async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ error: "Booking not found" });
    }

    // Delete the booking
    await Booking.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: "Booking deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting booking:", error);
    res.status(500).json({ error: "Failed to delete booking" });
  }
});

// Block dates
app.post("/api/block-dates", async (req, res) => {
  try {
    const { start_date, end_date, reason } = req.body;

    if (!start_date || !end_date) {
      return res
        .status(400)
        .json({ error: "Start date and end date are required" });
    }

    // Parse the date strings and create new Date objects
    const [startYear, startMonth, startDay] = start_date.split("-").map(Number);
    const [endYear, endMonth, endDay] = end_date.split("-").map(Number);

    const startDateObj = new Date(
      startYear,
      startMonth - 1,
      startDay,
      12,
      0,
      0
    );
    const endDateObj = new Date(endYear, endMonth - 1, endDay, 12, 0, 0);

    const newBlockedDate = new BlockedDate({
      start_date: startDateObj,
      end_date: endDateObj,
      reason: reason || "Blocked by admin",
    });

    const savedBlockedDate = await newBlockedDate.save();

    res.json({
      success: true,
      message: "Dates blocked successfully",
      blockedDate: savedBlockedDate,
    });
  } catch (error) {
    console.error("Error blocking dates:", error);
    res.status(500).json({ error: "Failed to block dates" });
  }
});

// Unblock dates (delete blocked date entry)
app.delete("/api/blocked-dates/:id", async (req, res) => {
  try {
    const blockedDateId = req.params.id;

    // Find the blocked date
    const blockedDate = await BlockedDate.findById(blockedDateId);

    if (!blockedDate) {
      return res.status(404).json({ error: "Blocked date not found" });
    }

    // Delete the blocked date
    await BlockedDate.findByIdAndDelete(blockedDateId);

    res.json({
      success: true,
      message: "Date unblocked successfully",
    });
  } catch (error) {
    console.error("Error unblocking date:", error);
    res.status(500).json({ error: "Failed to unblock date" });
  }
});

// Helper function to check if a date range overlaps with blocked dates
async function isDateRangeBlocked(startDate, endDate) {
  // Get all blocked dates
  const blockedDates = await BlockedDate.find();

  // Convert input dates to Date objects if they're not already
  const start = startDate instanceof Date ? startDate : new Date(startDate);
  const end = endDate instanceof Date ? endDate : new Date(endDate);

  // Set time to beginning/end of day for consistent comparison
  start.setHours(0, 0, 0, 0);
  end.setHours(23, 59, 59, 999);

  // Check each blocked date range for overlap
  for (const blockedDate of blockedDates) {
    const blockStart = new Date(blockedDate.start_date);
    const blockEnd = new Date(blockedDate.end_date);

    blockStart.setHours(0, 0, 0, 0);
    blockEnd.setHours(23, 59, 59, 999);

    // Check for overlap
    if (
      (start <= blockEnd && end >= blockStart) || // Date range overlaps with blocked range
      (blockStart <= end && blockEnd >= start) // Blocked range overlaps with date range
    ) {
      return {
        blocked: true,
        reason: blockedDate.reason,
      };
    }
  }

  return { blocked: false };
}

// Helper function to create dates in UTC to avoid timezone issues
function createUTCDate(dateString) {
  if (!dateString) return null;
  
  // Use the ISO string format with 'Z' to ensure UTC
  return new Date(dateString + 'T12:00:00Z');
}

// Submit complete enquiry (second form) - updated for date ranges
app.post("/submit-complete-enquiry", async (req, res) => {
  console.log("Received complete enquiry submission:");
  console.log(req.body);

  try {
    // Check if basic info is provided
    if (
      !req.body.name ||
      !req.body.email ||
      !req.body.mobile ||
      !req.body.enquiry_type
    ) {
      console.error("Missing basic information in complete enquiry");
      return res.status(400).sendFile(path.join(__dirname, "error.html"));
    }

    // Fix date handling for shoot dates - UPDATED to use UTC dates
    let shootDateStart = null;
    let shootDateEnd = null;
    let shootDate = null;

    if (req.body.shoot_date_start) {
      // Log the original date string
      console.log("Original shoot_date_start:", req.body.shoot_date_start);
      
      // Create a UTC date to avoid timezone issues
      shootDateStart = createUTCDate(req.body.shoot_date_start);
      
      console.log("Parsed shootDateStart:", shootDateStart);
      console.log("shootDateStart ISO:", shootDateStart.toISOString());
      console.log("shootDateStart local:", shootDateStart.toString());
    }

    if (req.body.shoot_date_end) {
      // Log the original date string
      console.log("Original shoot_date_end:", req.body.shoot_date_end);
      
      // Create a UTC date to avoid timezone issues
      shootDateEnd = createUTCDate(req.body.shoot_date_end);
      
      console.log("Parsed shootDateEnd:", shootDateEnd);
      console.log("shootDateEnd ISO:", shootDateEnd.toISOString());
      console.log("shootDateEnd local:", shootDateEnd.toString());
    }

    if (req.body.shoot_date) {
      // Log the original date string
      console.log("Original shoot_date:", req.body.shoot_date);
      
      // Create a UTC date to avoid timezone issues
      shootDate = createUTCDate(req.body.shoot_date);
      
      console.log("Parsed shootDate:", shootDate);
      console.log("shootDate ISO:", shootDate.toISOString());
      console.log("shootDate local:", shootDate.toString());
    }

    // Check if the selected date range overlaps with blocked dates
    if (shootDateStart && shootDateEnd) {
      const blockCheck = await isDateRangeBlocked(shootDateStart, shootDateEnd);
      if (blockCheck.blocked) {
        return res.status(409).json({
          error: "Date range unavailable",
          message: `The selected date range includes dates that are unavailable. Reason: ${
            blockCheck.reason || "Blocked by admin"
          }`,
        });
      }
    } else if (shootDate) {
      const blockCheck = await isDateRangeBlocked(shootDate, shootDate);
      if (blockCheck.blocked) {
        return res.status(409).json({
          error: "Date unavailable",
          message: `The selected date is unavailable. Reason: ${
            blockCheck.reason || "Blocked by admin"
          }`,
        });
      }
    }

    // Double-check if the selected dates are already booked
    if (shootDateStart && shootDateEnd) {
      // Create date objects for start and end of day for comparison
      const startDateForQuery = new Date(shootDateStart);
      startDateForQuery.setHours(0, 0, 0, 0);

      const endDateForQuery = new Date(shootDateEnd);
      endDateForQuery.setHours(23, 59, 59, 999);

      console.log(
        "Checking date range:",
        startDateForQuery,
        "to",
        endDateForQuery
      );

      // Check bookings for conflicts with the selected date range
      const existingBooking = await Booking.findOne({
        $or: [
          // Check if start date falls within an existing booking
          {
            $and: [
              { shoot_date_start: { $lte: endDateForQuery } },
              { shoot_date_end: { $gte: startDateForQuery } },
            ],
          },
          // Check against legacy single date
          { shoot_date: { $gte: startDateForQuery, $lte: endDateForQuery } },
        ],
      });

      if (existingBooking) {
        console.error(
          "Date range already booked:",
          req.body.shoot_date_start,
          "to",
          req.body.shoot_date_end
        );
        return res.status(409).json({
          error: "Date range already booked",
          message:
            "One or more dates in your selected range are already booked. Please choose another date range.",
        });
      }
    } else if (shootDate) {
      // Legacy single date check
      const dateForQuery = new Date(shootDate);
      dateForQuery.setHours(0, 0, 0, 0);

      const dateEndForQuery = new Date(shootDate);
      dateEndForQuery.setHours(23, 59, 59, 999);

      console.log("Checking single date:", dateForQuery);

      // Check bookings for conflicts with the selected date
      const existingBooking = await Booking.findOne({
        $or: [
          // Check against single date
          { shoot_date: { $gte: dateForQuery, $lte: dateEndForQuery } },
          // Check if date falls within a range
          {
            $and: [
              { shoot_date_start: { $lte: dateEndForQuery } },
              { shoot_date_end: { $gte: dateForQuery } },
            ],
          },
        ],
      });

      if (existingBooking) {
        console.error("Date already booked:", req.body.shoot_date);
        return res.status(409).json({
          error: "Date already booked",
          message:
            "The selected date is already booked. Please choose another date.",
        });
      }
    }

    // Handle child_dob date - UPDATED to use UTC date
    let childDob = null;
    if (req.body.child_dob) {
      console.log("Original child_dob:", req.body.child_dob);
      childDob = createUTCDate(req.body.child_dob);
      console.log("Parsed childDob:", childDob);
    }

    const newEnquiry = new Enquiry({
      name: req.body.name,
      email: req.body.email,
      mobile: req.body.mobile,
      enquiry_type: req.body.enquiry_type,
      child_dob: childDob,
      child_weight_kg: req.body.child_weight_kg,
      gender: req.body.gender,
      address: req.body.address,
      allergies: req.body.allergies,
      preferred_package: req.body.preferred_package,
      // Use our properly constructed date objects
      shoot_date: shootDate,
      shoot_date_start: shootDateStart || shootDate,
      shoot_date_end: shootDateEnd || shootDate,
    });

    // Log the enquiry object before saving
    console.log("Enquiry to be saved:", {
      shoot_date: newEnquiry.shoot_date,
      shoot_date_start: newEnquiry.shoot_date_start,
      shoot_date_end: newEnquiry.shoot_date_end
    });

    const savedEnquiry = await newEnquiry.save();
    
    // Log the saved enquiry to verify dates were stored correctly
    console.log("Saved enquiry:", {
      id: savedEnquiry._id,
      shoot_date: savedEnquiry.shoot_date,
      shoot_date_start: savedEnquiry.shoot_date_start,
      shoot_date_end: savedEnquiry.shoot_date_end
    });
    
    console.log("Complete enquiry saved successfully:", savedEnquiry._id);

    res.sendFile(path.join(__dirname, "success.html"));
  } catch (error) {
    console.error("Error saving complete enquiry:", error.message);

    if (error.name === "ValidationError") {
      const errorMessages = Object.values(error.errors)
        .map((el) => el.message)
        .join(", ");
      console.error("Validation Errors:", errorMessages);
      res.status(400).sendFile(path.join(__dirname, "error.html"));
    } else {
      res.status(500).sendFile(path.join(__dirname, "error.html"));
    }
  }
});

app.get("/api/calendar-data", async (req, res) => {
  try {
    // Get all bookings except those with refunded status
    const bookings = await Booking.find({
      payment_status: { $ne: "Refunded" },
    });

    // Get all enquiries
    const enquiries = await Enquiry.find();

    // Get all blocked dates
    const blockedDates = await BlockedDate.find();

    // Format the data for calendar visualization
    const calendarData = {
      bookings: bookings.map((booking) => ({
        id: booking._id,
        name: booking.name,
        email: booking.email,
        mobile: booking.mobile,
        enquiry_type: booking.enquiry_type,
        status: booking.status,
        payment_status: booking.payment_status,
        shoot_date: booking.shoot_date,
        shoot_date_start: booking.shoot_date_start,
        shoot_date_end: booking.shoot_date_end,
        preferred_package: booking.preferred_package || "N/A",
        type: "booking",
      })),
      enquiries: enquiries.map((enquiry) => ({
        id: enquiry._id,
        name: enquiry.name,
        email: enquiry.email,
        mobile: enquiry.mobile,
        enquiry_type: enquiry.enquiry_type,
        shoot_date: enquiry.shoot_date,
        shoot_date_start: enquiry.shoot_date_start,
        shoot_date_end: enquiry.shoot_date_end,
        preferred_package: enquiry.preferred_package || "N/A",
        submissionDate: enquiry.submissionDate,
        type: "enquiry",
      })),
      blockedDates: blockedDates.map((blockedDate) => ({
        id: blockedDate._id,
        start_date: blockedDate.start_date,
        end_date: blockedDate.end_date,
        reason: blockedDate.reason,
        created_at: blockedDate.created_at,
        type: "blocked",
      })),
    };

    res.json(calendarData);
  } catch (error) {
    console.error("Error fetching calendar data:", error);
    res.status(500).json({ error: "Failed to fetch calendar data" });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log(
    `Form page available at http://localhost:${PORT}/framesbymaheshform.html`
  );
  console.log(
    `Admin page available at http://localhost:${PORT}/adminpage.html`
  );
});
