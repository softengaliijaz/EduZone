import React from "react";
import {
  Target,
  Star,
  Award,
  TrendingUp,
  Users,
  Zap,
  Shield,
  Globe,
  HelpCircle,
  Phone,
  Clock,
  Mail,
  MapPin,
} from "lucide-react";

// ============================================
// SECTION 1: ORGANIZATION & PARTNER DATA
// ============================================

/**
 * Shared partner records for both homepage partnership showcases.
 */
export const partnersData = [
  { name: "Students", description: "Discover courses, track progress, and continue learning", color: "from-blue-500 to-cyan-400" },
  { name: "Instructors", description: "Create courses and monitor learning activity", color: "from-purple-500 to-pink-400" },
  { name: "Administrators", description: "Manage users, content, and platform analytics", color: "from-green-500 to-emerald-400" },
];

export const organizations = partnersData;
export const statisticPartnersData = partnersData;

// ============================================
// SECTION 2: PLATFORM STATISTICS
// ============================================

/**
 * Key platform statistics for dashboard/hero sections
 * Uses emoji icons for visual appeal
 */
export const statisticsScreenData = [
  {
    value: "Student",
    label: "Learning Workspace",
    description: "Course discovery and progress tracking",
    icon: "📚",
  },
  {
    value: "Instructor",
    label: "Teaching Workspace",
    description: "Course management and learner analytics",
    icon: "👩‍🏫",
  },
  {
    value: "Admin",
    label: "Management Workspace",
    description: "Users, content, and platform oversight",
    icon: "🛡️",
  },
  {
    value: "MERN",
    label: "Full-Stack Platform",
    description: "React, Redux, Node.js, Express, and MongoDB",
    icon: "⚙️",
  },
];

// ============================================
// SECTION 3: ABOUT US / WHY CHOOSE US
// ============================================

/**
 * Main about us section content
 */
export const aboutUsData = {
  heading: "Why Choose EduZone",
  subheading: "Empowering Learners Across the Globe",
  description:
    "EduZone provides a platform for quality learning with industry-standard content, expert mentors, and hands-on projects. We are committed to delivering knowledge that drives success, fostering growth for students of all levels.",
};

/**
 * Feature highlights for the about us section
 * Each feature includes an icon, title, description and gradient color
 */
export const aboutUsScreenFeaturesData = [
  {
    icon: <Target className="w-6 h-6" />,
    title: "Clear Learning Paths",
    description: "Structured curriculum designed for career success",
    gradient: "from-blue-500 to-cyan-400",
  },
  {
    icon: <Users className="w-6 h-6" />,
    title: "Expert Community",
    description: "Learn alongside peers and industry professionals",
    gradient: "from-purple-500 to-pink-400",
  },
  {
    icon: <Globe className="w-6 h-6" />,
    title: "Global Accessibility",
    description: "Access courses from anywhere, anytime",
    gradient: "from-green-500 to-emerald-400",
  },
  {
    icon: <Award className="w-6 h-6" />,
    title: "Certified Excellence",
    description: "Industry-recognized certifications",
    gradient: "from-orange-500 to-yellow-400",
  },
];

/**
 * Statistics for about us section with colored text
 */
export const aboutUsScreenStatsData = [
  { value: "3", label: "User Roles", color: "text-blue-600" },
  { value: "MERN", label: "Technology Stack", color: "text-purple-600" },
  { value: "JWT", label: "Secure Sessions", color: "text-green-600" },
  { value: "Live", label: "Database Workflows", color: "text-orange-600" },
];

// ============================================
// SECTION 4: COURSE FEEDBACK & TESTIMONIALS
// ============================================

/**
 * Customer testimonials/reviews for courses
 * Includes author details, ratings, and gradient backgrounds
 */
export const coursesFeedBackTestimonialsData = [];

/**
 * Feedback statistics with icons and colors
 */
export const coursesFeedBackStatsData = [
  {
    value: "Course",
    label: "Discovery",
    icon: <Users className="w-5 h-5" />,
    color: "text-blue-600",
  },
  {
    value: "Lesson",
    label: "Progress",
    icon: <Star className="w-5 h-5" />,
    color: "text-purple-600",
  },
  {
    value: "Rating",
    label: "Learner Feedback",
    icon: <TrendingUp className="w-5 h-5" />,
    color: "text-green-600",
  },
  {
    value: "Role",
    label: "Based Access",
    icon: <Award className="w-5 h-5" />,
    color: "text-orange-600",
  },
];

// ============================================
// SECTION 5: FAQ / HELP CATEGORIES
// ============================================

/**
 * FAQ categories with icons and question counts
 * Used to organize help/support questions
 */
export const askedQuestionsCategoriesData = [
  {
    icon: <Shield className="w-5 h-5" />,
    label: "Account & Security",
    count: 3,
  },
  {
    icon: <Zap className="w-5 h-5" />,
    label: "Courses & Learning",
    count: 5,
  },
  {
    icon: <Globe className="w-5 h-5" />,
    label: "Platform Features",
    count: 4,
  },
  {
    icon: <HelpCircle className="w-5 h-5" />,
    label: "General Support",
    count: 3,
  },
];

// ============================================
// SECTION 6: CONTACT INFORMATION
// ============================================

/**
 * Contact information cards with icons, links, and gradient colors
 */
export const contactUsScreenData = [
  {
    icon: <Phone className="w-5 h-5" />,
    title: "Phone Number",
    value: "+92 302 8186660",
    href: "tel:+923028186660",
    color: "from-blue-500 to-cyan-400",
  },
  {
    icon: <Mail className="w-5 h-5" />,
    title: "Email Address",
    value: "softeng.aliijaz@gmail.com",
    href: "mailto:softeng.aliijaz@gmail.com",
    color: "from-purple-500 to-pink-400",
  },
  {
    icon: <MapPin className="w-5 h-5" />,
    title: "Location",
    value: "Lahore, Pakistan",
    href: "#",
    color: "from-green-500 to-emerald-400",
  },
  {
    icon: <Clock className="w-5 h-5" />,
    title: "Office Hours",
    value: "Mon - Fri, 9am - 5pm",
    href: "#",
    color: "from-orange-500 to-yellow-400",
  },
];
