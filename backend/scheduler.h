#pragma once

#include "json.hpp"

#include <string>
#include <vector>

struct Job {
  std::string id;
  int deadline;
  int profit;
};

struct TraceStep {
  Job job;
  int triedSlot;
  bool assigned;
  int assignedSlot;
  std::string reason;
};

class JobScheduler {
 public:
  void addJob(const std::string& id, int deadline, int profit);
  void reset();
  void schedule();
  nlohmann::json toJSON() const;

  const std::vector<Job>& getJobs() const;

 private:
  std::vector<Job> jobs;
  std::vector<Job> scheduledJobs;
  std::vector<TraceStep> trace;
  int totalSlots = 0;
};
