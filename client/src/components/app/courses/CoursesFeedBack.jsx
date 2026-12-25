import React from "react";
import {
  Quote,
  Star,
  TrendingUp,
  Sparkles,
} from "lucide-react";
import {
  coursesFeedBackStatsData,
} from "../../../utils/AppUtils";

const CoursesFeedBack = () => {
  return (
    <section className="relative bg-gradient-to-br from-gray-50 to-blue-50 py-20 px-4 sm:px-6 lg:px-8 overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0">
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-blue-200/30 rounded-full mix-blend-multiply filter blur-3xl"></div>
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-purple-200/30 rounded-full mix-blend-multiply filter blur-3xl"></div>
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Header Section */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-gradient-to-r from-blue-50 to-purple-50 text-blue-700 rounded-full text-sm font-semibold mb-4">
            <Sparkles className="w-4 h-4" />
            LEARNER FEEDBACK
          </div>
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            Learning{" "}
            <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Experiences
            </span>
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Discover courses and share feedback based on your learning
            experience.
          </p>
        </div>

        {/* Stats Bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-16">
          {coursesFeedBackStatsData.map((stat, index) => (
            <div
              key={index}
              className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-gray-100"
            >
              <div className="flex items-center gap-3 mb-3">
                <div
                  className={`p-2 rounded-lg ${stat.color.replace("text", "bg")}/10`}
                >
                  <div className={stat.color}>{stat.icon}</div>
                </div>
                <div className="text-3xl font-bold text-gray-900">
                  {stat.value}
                </div>
              </div>
              <div className="text-sm text-gray-600 font-medium">
                {stat.label}
              </div>
            </div>
          ))}
        </div>

        {/* Testimonial Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Left Column */}
          <div className="space-y-8">
            <div>
              <div className="inline-flex items-center gap-2 text-blue-700 font-semibold mb-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                VERIFIED COURSE INFORMATION
              </div>
              <h3 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                Built for{" "}
                <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  Practical Learning
                </span>
              </h3>
              <p className="text-gray-600 text-lg">
                Course pages present descriptions, curriculum, ratings, and
                progress information from the platform database.
              </p>
            </div>

            {/* Achievement Badges */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 border border-gray-100 shadow-sm">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-6 h-6 rounded-md bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center">
                    <Star className="w-3 h-3 text-white" />
                  </div>
                  <span className="text-sm font-semibold text-gray-900">
                    Top Rated
                  </span>
                </div>
                <p className="text-xs text-gray-500">
                  Course details and learner ratings are shown where available
                </p>
              </div>
              <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 border border-gray-100 shadow-sm">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-6 h-6 rounded-md bg-gradient-to-br from-green-500 to-emerald-400 flex items-center justify-center">
                    <TrendingUp className="w-3 h-3 text-white" />
                  </div>
                  <span className="text-sm font-semibold text-gray-900">
                    Career Impact
                  </span>
                </div>
                <p className="text-xs text-gray-500">
                  Progress reflects completed lessons and enrolled course activity
                </p>
              </div>
            </div>
          </div>

          {/* Right Column - Database-backed Feedback State */}
          <div className="rounded-3xl border border-blue-100 bg-white/90 p-8 text-center shadow-xl md:p-12">
            <Quote className="mx-auto h-10 w-10 text-blue-600" />
            <h3 className="mt-5 text-2xl font-bold text-gray-900">
              Learner feedback appears with verified course data
            </h3>
            <p className="mx-auto mt-3 max-w-md text-gray-600">
              Public pages do not display invented testimonials or platform-wide
              metrics.
            </p>
          </div>
        </div>

        {/* Call to Action */}
        <div className="text-center mt-20">
          <h3 className="text-2xl font-bold text-gray-900 mb-6">
            Ready to Share Your Success Story?
          </h3>
          <a
            href="/courses/courses-list"
            className="group relative inline-flex bg-gradient-to-r from-gray-900 to-gray-800 text-white font-semibold py-4 px-10 rounded-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-xl"></div>
            <span className="relative flex items-center gap-3">
              Join Our Learning Community
              <svg
                className="w-6 h-6 group-hover:translate-x-2 transition-transform"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M17 8l4 4m0 0l-4 4m4-4H3"
                />
              </svg>
            </span>
          </a>
        </div>
      </div>
    </section>
  );
};

export default CoursesFeedBack;
