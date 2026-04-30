#include "scheduler.h"

#include <algorithm>

namespace {

constexpr const char* kIdleJobId = "IDLE";

Job idleJob() {
  return {kIdleJobId, 0, 0};
}

}  // namespace

void JobScheduler::addJob(const std::string& id, int deadline, int profit) {
  jobs.push_back({id, deadline, profit});
}

void JobScheduler::reset() {
  jobs.clear();
  scheduledJobs.clear();
  trace.clear();
  totalSlots = 0;
}

const std::vector<Job>& JobScheduler::getJobs() const {
  return jobs;
}

void JobScheduler::schedule() {
  trace.clear();
  totalSlots = 0;

  for (const auto& job : jobs) {
    totalSlots = std::max(totalSlots, job.deadline);
  }

  scheduledJobs.assign(totalSlots, idleJob());

  std::vector<Job> sortedJobs = jobs;
  std::sort(sortedJobs.begin(), sortedJobs.end(), [](const Job& a,
                                                     const Job& b) {
    if (a.profit == b.profit) {
      return a.deadline < b.deadline;
    }
    return a.profit > b.profit;
  });

  for (const auto& job : sortedJobs) {
    int lastSlot = std::min(job.deadline, totalSlots);
    bool assigned = false;
    int assignedSlot = -1;
    int triedSlot = lastSlot;

    for (int slot = lastSlot - 1; slot >= 0; --slot) {
      triedSlot = slot + 1;
      if (scheduledJobs[slot].id == kIdleJobId) {
        scheduledJobs[slot] = job;
        assigned = true;
        assignedSlot = slot + 1;
        break;
      }
    }

    trace.push_back({
        job,
        triedSlot,
        assigned,
        assignedSlot,
        assigned ? "Placed in the latest free slot before its deadline"
                 : "No free slot available before the deadline",
    });
  }
}

nlohmann::json JobScheduler::toJSON() const {
  nlohmann::json result;
  nlohmann::json jobsJson = nlohmann::json::array();
  nlohmann::json slotsJson = nlohmann::json::array();
  nlohmann::json traceJson = nlohmann::json::array();
  int totalProfit = 0;
  int scheduledCount = 0;

  for (const auto& job : jobs) {
    jobsJson.push_back({
        {"id", job.id},
        {"deadline", job.deadline},
        {"profit", job.profit},
    });
  }

  for (int i = 0; i < totalSlots; ++i) {
    const Job& job = scheduledJobs[i];
    bool idle = job.id == kIdleJobId;

    if (!idle) {
      totalProfit += job.profit;
      scheduledCount += 1;
    }

    slotsJson.push_back({
        {"slot", i + 1},
        {"jobId", idle ? kIdleJobId : job.id},
        {"profit", idle ? 0 : job.profit},
    });
  }

  for (std::size_t i = 0; i < trace.size(); ++i) {
    const TraceStep& step = trace[i];
    traceJson.push_back({
        {"step", static_cast<int>(i + 1)},
        {"jobId", step.job.id},
        {"deadline", step.job.deadline},
        {"profit", step.job.profit},
        {"triedSlot", step.triedSlot},
        {"assignedSlot", step.assignedSlot},
        {"skipped", !step.assigned},
        {"reason", step.reason},
    });
  }

  result["success"] = true;
  result["jobs"] = jobsJson;
  result["slots"] = slotsJson;
  result["trace"] = traceJson;
  result["totalProfit"] = totalProfit;
  result["scheduledCount"] = scheduledCount;
  result["totalJobs"] = static_cast<int>(jobs.size());
  return result;
}
