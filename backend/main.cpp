#include "httplib.h"
#include "json.hpp"
#include "scheduler.h"

#include <iostream>
#include <string>

using json = nlohmann::json;

namespace {

json jobToJson(const Job& job) {
  return {
      {"id", job.id},
      {"deadline", job.deadline},
      {"profit", job.profit},
  };
}

void setJsonResponse(httplib::Response& res, const json& body,
                     int status = 200) {
  res.status = status;
  res.set_content(body.dump(2), "application/json");
}

void addCorsHeaders(httplib::Response& res) {
  res.set_header("Access-Control-Allow-Origin", "*");
  res.set_header("Access-Control-Allow-Methods",
                 "GET, POST, DELETE, OPTIONS");
  res.set_header("Access-Control-Allow-Headers", "Content-Type");
}

bool isValidJob(const json& body, std::string& error) {
  if (!body.contains("id") || !body["id"].is_string() ||
      body["id"].get<std::string>().empty()) {
    error = "Job id is required";
    return false;
  }

  if (!body.contains("deadline") || !body["deadline"].is_number_integer() ||
      body["deadline"].get<int>() < 1) {
    error = "Deadline must be an integer greater than or equal to 1";
    return false;
  }

  if (!body.contains("profit") || !body["profit"].is_number_integer() ||
      body["profit"].get<int>() <= 0) {
    error = "Profit must be an integer greater than 0";
    return false;
  }

  return true;
}

}  // namespace

int main() {
  httplib::Server server;
  JobScheduler scheduler;

  server.set_pre_routing_handler([](const httplib::Request&,
                                    httplib::Response& res) {
    addCorsHeaders(res);
    return httplib::Server::HandlerResponse::Unhandled;
  });

  server.Options(".*", [](const httplib::Request&, httplib::Response& res) {
    addCorsHeaders(res);
    res.status = 204;
  });

  server.set_mount_point("/", "./frontend");

  server.Post("/api/jobs/add", [&](const httplib::Request& req,
                                   httplib::Response& res) {
    try {
      json body = json::parse(req.body);
      std::string error;

      if (!isValidJob(body, error)) {
        setJsonResponse(res, {{"success", false}, {"message", error}}, 400);
        return;
      }

      std::string id = body["id"].get<std::string>();
      scheduler.addJob(id, body["deadline"].get<int>(),
                       body["profit"].get<int>());

      setJsonResponse(res, {
          {"success", true},
          {"message", "Job " + id + " added"},
      });
    } catch (const std::exception& ex) {
      setJsonResponse(res, {
          {"success", false},
          {"message", std::string("Invalid JSON: ") + ex.what()},
      }, 400);
    }
  });

  server.Post("/api/jobs/load-sample", [&](const httplib::Request&,
                                           httplib::Response& res) {
    scheduler.reset();
    scheduler.addJob("J1", 2, 100);
    scheduler.addJob("J2", 1, 19);
    scheduler.addJob("J3", 2, 27);
    scheduler.addJob("J4", 1, 25);
    scheduler.addJob("J5", 3, 15);
    scheduler.addJob("J6", 4, 45);
    scheduler.addJob("J7", 3, 63);
    scheduler.addJob("J8", 2, 75);

    setJsonResponse(res, {{"success", true}, {"count", 8}});
  });

  server.Get("/api/jobs", [&](const httplib::Request&,
                              httplib::Response& res) {
    json jobs = json::array();
    for (const auto& job : scheduler.getJobs()) {
      jobs.push_back(jobToJson(job));
    }

    setJsonResponse(res, {{"success", true}, {"jobs", jobs}});
  });

  server.Post("/api/schedule", [&](const httplib::Request&,
                                   httplib::Response& res) {
    scheduler.schedule();
    setJsonResponse(res, scheduler.toJSON());
  });

  server.Delete("/api/jobs/reset", [&](const httplib::Request&,
                                       httplib::Response& res) {
    scheduler.reset();
    setJsonResponse(res, {{"success", true}});
  });

  std::cout << "Job Scheduler server running at http://localhost:8080\n";
  if (!server.listen("0.0.0.0", 8080)) {
    std::cerr << "Failed to start server on port 8080\n";
    return 1;
  }

  return 0;
}
