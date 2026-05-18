import { Router } from "express";
import { db } from "@workspace/db";
import { projects } from "@workspace/db";
import { conversations } from "@workspace/db";
import { eq, desc, count, sql } from "drizzle-orm";
import {
  CreateProjectBody,
  UpdateProjectBody,
  GetProjectParams,
  UpdateProjectParams,
  DeleteProjectParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/projects/stats", async (req, res) => {
  try {
    const [totalProjects] = await db
      .select({ count: count() })
      .from(projects);

    const [totalConversations] = await db
      .select({ count: count() })
      .from(conversations);

    const typeCounts = await db
      .select({ type: projects.type, count: count() })
      .from(projects)
      .groupBy(projects.type);

    const recentActivity = await db
      .select()
      .from(projects)
      .orderBy(desc(projects.updatedAt))
      .limit(5);

    const countByType = (type: string) =>
      typeCounts.find((r) => r.type === type)?.count ?? 0;

    res.json({
      totalProjects: totalProjects.count,
      totalConversations: totalConversations.count,
      designProjects: countByType("design"),
      analysisProjects: countByType("analysis"),
      videoProjects: countByType("video"),
      recentActivity,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get project stats");
    res.status(500).json({ error: "Failed to get project stats" });
  }
});

router.get("/projects", async (req, res) => {
  try {
    const result = await db
      .select()
      .from(projects)
      .orderBy(desc(projects.updatedAt));
    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to list projects");
    res.status(500).json({ error: "Failed to list projects" });
  }
});

router.post("/projects", async (req, res) => {
  const parsed = CreateProjectBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  try {
    const [project] = await db
      .insert(projects)
      .values({
        name: parsed.data.name,
        type: parsed.data.type,
        description: parsed.data.description,
        thumbnailUrl: parsed.data.thumbnailUrl,
        conversationId: parsed.data.conversationId,
      })
      .returning();
    res.status(201).json(project);
  } catch (err) {
    req.log.error({ err }, "Failed to create project");
    res.status(500).json({ error: "Failed to create project" });
  }
});

router.get("/projects/:id", async (req, res) => {
  const parsed = GetProjectParams.safeParse({ id: parseInt(req.params.id, 10) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  try {
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, parsed.data.id));
    if (!project) {
      res.status(404).json({ error: "Project not found" });
      return;
    }
    res.json(project);
  } catch (err) {
    req.log.error({ err }, "Failed to get project");
    res.status(500).json({ error: "Failed to get project" });
  }
});

router.patch("/projects/:id", async (req, res) => {
  const paramsParsed = UpdateProjectParams.safeParse({ id: parseInt(req.params.id, 10) });
  if (!paramsParsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const bodyParsed = UpdateProjectBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: bodyParsed.error.message });
    return;
  }

  try {
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, paramsParsed.data.id));
    if (!project) {
      res.status(404).json({ error: "Project not found" });
      return;
    }

    const [updated] = await db
      .update(projects)
      .set({
        ...bodyParsed.data,
        updatedAt: sql`NOW()`,
      })
      .where(eq(projects.id, paramsParsed.data.id))
      .returning();
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Failed to update project");
    res.status(500).json({ error: "Failed to update project" });
  }
});

router.delete("/projects/:id", async (req, res) => {
  const parsed = DeleteProjectParams.safeParse({ id: parseInt(req.params.id, 10) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  try {
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, parsed.data.id));
    if (!project) {
      res.status(404).json({ error: "Project not found" });
      return;
    }
    await db.delete(projects).where(eq(projects.id, parsed.data.id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete project");
    res.status(500).json({ error: "Failed to delete project" });
  }
});

export default router;
