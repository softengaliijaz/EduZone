import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axiosInstance from "../../services/axios";

const apiError = (error, rejectWithValue) =>
  rejectWithValue({
    message: error.response?.data?.message || error.message || "Jobs request failed.",
    statusCode: error.response?.status,
  });

export const fetchJobs = createAsyncThunk("jobs/fetchJobs", async (filters = {}, { rejectWithValue }) => {
  try {
    const { data } = await axiosInstance.get("/api/jobs", { params: filters });
    return { jobs: data?.data || [], pagination: data?.pagination };
  } catch (error) {
    return apiError(error, rejectWithValue);
  }
});

export const fetchSavedJobs = createAsyncThunk("jobs/fetchSavedJobs", async (_, { rejectWithValue }) => {
  try {
    const { data } = await axiosInstance.get("/api/jobs/saved");
    return data?.data || [];
  } catch (error) {
    return apiError(error, rejectWithValue);
  }
});

export const toggleSavedJob = createAsyncThunk("jobs/toggleSavedJob", async (jobId, { rejectWithValue }) => {
  try {
    const { data } = await axiosInstance.post(`/api/jobs/${jobId}/save`);
    return { jobId, isSaved: data?.data?.isSaved };
  } catch (error) {
    return apiError(error, rejectWithValue);
  }
});

export const applyToJob = createAsyncThunk("jobs/applyToJob", async ({ jobId, application }, { rejectWithValue }) => {
  try {
    const { data } = await axiosInstance.post(`/api/jobs/${jobId}/applications`, application);
    return { jobId, application: data?.data };
  } catch (error) {
    return apiError(error, rejectWithValue);
  }
});

export const fetchMyApplications = createAsyncThunk("jobs/fetchMyApplications", async (_, { rejectWithValue }) => {
  try {
    const { data } = await axiosInstance.get("/api/jobs/applications/me");
    return data?.data || [];
  } catch (error) {
    return apiError(error, rejectWithValue);
  }
});

export const withdrawApplication = createAsyncThunk("jobs/withdrawApplication", async (applicationId, { rejectWithValue }) => {
  try {
    const { data } = await axiosInstance.patch(`/api/jobs/applications/${applicationId}/withdraw`);
    return data?.data;
  } catch (error) {
    return apiError(error, rejectWithValue);
  }
});

export const fetchManagedJobs = createAsyncThunk("jobs/fetchManagedJobs", async (_, { rejectWithValue }) => {
  try {
    const { data } = await axiosInstance.get("/api/jobs/managed");
    return data?.data || [];
  } catch (error) {
    return apiError(error, rejectWithValue);
  }
});

export const createJob = createAsyncThunk("jobs/createJob", async (payload, { rejectWithValue }) => {
  try {
    const { data } = await axiosInstance.post("/api/jobs", payload);
    return data?.data;
  } catch (error) {
    return apiError(error, rejectWithValue);
  }
});

export const fetchJobApplicants = createAsyncThunk("jobs/fetchJobApplicants", async (jobId, { rejectWithValue }) => {
  try {
    const { data } = await axiosInstance.get(`/api/jobs/${jobId}/applications`);
    return { jobId, applicants: data?.data || [] };
  } catch (error) {
    return apiError(error, rejectWithValue);
  }
});

export const updateApplicationStatus = createAsyncThunk("jobs/updateApplicationStatus", async ({ applicationId, status }, { rejectWithValue }) => {
  try {
    const { data } = await axiosInstance.patch(`/api/jobs/applications/${applicationId}/status`, { status });
    return data?.data;
  } catch (error) {
    return apiError(error, rejectWithValue);
  }
});

const updateJobEverywhere = (state, jobId, updater) => {
  [state.jobs, state.savedJobs, state.managedJobs].forEach((list) => {
    const job = list.find((item) => item._id === jobId);
    if (job) updater(job);
  });
};

const jobsSlice = createSlice({
  name: "jobs",
  initialState: {
    jobs: [],
    savedJobs: [],
    myApplications: [],
    managedJobs: [],
    applicantsByJob: {},
    pagination: null,
    status: "idle",
    actionStatus: "idle",
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchJobs.pending, (state) => { state.status = "loading"; })
      .addCase(fetchJobs.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.jobs = action.payload.jobs;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchJobs.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload?.message;
      })
      .addCase(fetchSavedJobs.fulfilled, (state, action) => { state.savedJobs = action.payload; })
      .addCase(toggleSavedJob.fulfilled, (state, action) => {
        updateJobEverywhere(state, action.payload.jobId, (job) => { job.isSaved = action.payload.isSaved; });
        if (!action.payload.isSaved) state.savedJobs = state.savedJobs.filter((job) => job._id !== action.payload.jobId);
      })
      .addCase(applyToJob.pending, (state) => { state.actionStatus = "loading"; })
      .addCase(applyToJob.fulfilled, (state, action) => {
        state.actionStatus = "succeeded";
        updateJobEverywhere(state, action.payload.jobId, (job) => { job.applicationStatus = "submitted"; });
        state.myApplications.unshift(action.payload.application);
      })
      .addCase(applyToJob.rejected, (state, action) => {
        state.actionStatus = "failed";
        state.error = action.payload?.message;
      })
      .addCase(fetchMyApplications.fulfilled, (state, action) => { state.myApplications = action.payload; })
      .addCase(withdrawApplication.fulfilled, (state, action) => {
        const current = state.myApplications.find((item) => item._id === action.payload._id);
        if (current) current.status = "withdrawn";
      })
      .addCase(fetchManagedJobs.fulfilled, (state, action) => { state.managedJobs = action.payload; })
      .addCase(createJob.fulfilled, (state, action) => { state.managedJobs.unshift(action.payload); })
      .addCase(fetchJobApplicants.fulfilled, (state, action) => {
        state.applicantsByJob[action.payload.jobId] = action.payload.applicants;
      })
      .addCase(updateApplicationStatus.fulfilled, (state, action) => {
        Object.values(state.applicantsByJob).forEach((items) => {
          const application = items.find((item) => item._id === action.payload._id);
          if (application) application.status = action.payload.status;
        });
      });
  },
});

export default jobsSlice.reducer;
