# User Instruction Memory

This file records user instructions, preferences, and teachings for reference in future interactions.

## Format

### User Instruction Entry
User instruction entries should follow this format:

[User Instruction Summary]
- Date: [YYYY-MM-DD]
- Context: [Mentioned scenario or time]
- Instructions:
  - [Content of user teaching or instruction, described line by line]

### Project Knowledge Entry
Entries discovered by the Agent during task execution should follow this format:

[Project Knowledge Summary]
- Date: [YYYY-MM-DD]
- Context: Discovered by Agent while performing [specific task description]
- Category: [Operations & Deployment|Build Methods|Testing Methods|Troubleshooting & Debugging|Workflow & Collaboration|Environment Configuration]
- Instructions:
  - [Specific knowledge points, described line by line]

## Deduplication Strategy
- Before adding a new entry, check for similar or identical instructions.
- If a duplicate is found, skip the new entry or merge it with the existing one.
- When merging, update the context or date information.
- This helps avoid redundant entries and keeps the memory file tidy.

## Entries

[端口管理：新服务一律新开端口，旧端口服务保持运行]
- Date: 2026-12-03
- Context: 部署 hello-world 导航站与控制台（8000 端口）后，用户明确端口管理规则
- Instructions:
  - 以后启动任何新服务，无论数量多少，一律使用新端口
  - 已有端口上的服务保持运行、继续可用，不主动停止、重启或替换
  - 仅当用户明确说明时，才允许改动或停止旧端口上的服务
