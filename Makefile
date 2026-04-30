CXX := g++
CXXFLAGS := -std=c++17 -pthread -Wall -Wextra -pedantic
TARGET := JobScheduler
SOURCES := backend/main.cpp backend/scheduler.cpp

.PHONY: all run clean deps

all:
	$(CXX) $(CXXFLAGS) -o $(TARGET) $(SOURCES)

run: all
	@(sleep 1; \
		if command -v open >/dev/null 2>&1; then \
			open http://localhost:8080; \
		elif command -v xdg-open >/dev/null 2>&1; then \
			xdg-open http://localhost:8080; \
		fi) &
	./$(TARGET)

clean:
	rm -f $(TARGET)

deps:
	@echo "Download cpp-httplib:"
	@echo "wget https://raw.githubusercontent.com/yhirose/cpp-httplib/master/httplib.h -O backend/httplib.h"
	@echo "Download nlohmann/json:"
	@echo "wget https://raw.githubusercontent.com/nlohmann/json/develop/single_include/nlohmann/json.hpp -O backend/json.hpp"
