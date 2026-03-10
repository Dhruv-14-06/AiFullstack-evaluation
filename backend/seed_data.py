"""Seed the database with demo data: users, roadmap, nodes, and assignments."""
import asyncio
from app.database import async_session, engine, Base
from sqlalchemy import select
from app.models.user import User, UserRole
from app.models.roadmap import Roadmap, RoadmapNode
from app.models.progress import UserRoadmapAssignment, UserNodeProgress, NodeStatus
from app.services.auth import hash_password


async def seed():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with async_session() as db:
        # --- Create Users ---
        admin = User(
            email="admin@skillnexus.com",
            hashed_password=hash_password("admin123"),
            full_name="Admin User",
            role=UserRole.admin,
            xp=0,
            level=1,
        )
        learner = User(
            email="learner@skillnexus.com",
            hashed_password=hash_password("learner123"),
            full_name="Jane Learner",
            role=UserRole.learner,
            xp=250,
            level=1,
        )
        manager = User(
            email="manager@skillnexus.com",
            hashed_password=hash_password("manager123"),
            full_name="Manager Smith",
            role=UserRole.manager,
            xp=0,
            level=1,
        )
        db.add_all([admin, learner, manager])
        await db.flush()
        await db.refresh(admin)
        await db.refresh(learner)

        # --- Create Frontend Developer 2026 Roadmap ---
        roadmap = Roadmap(
            title="Frontend Developer 2026",
            description="A comprehensive roadmap to become a modern frontend developer. Covers fundamentals through advanced frameworks and tooling.",
            created_by=admin.id,
        )
        db.add(roadmap)
        await db.flush()
        await db.refresh(roadmap)

        # Nodes with hierarchical structure
        nodes_data = [
            # Root nodes (level 0)
            {"title": "Internet Basics", "desc": "How the internet works, DNS, hosting, HTTP/HTTPS protocols.", "parent": None, "order": 0},
            {"title": "HTML", "desc": "Semantic HTML5, forms, accessibility, SEO basics.", "parent": None, "order": 1},
            {"title": "CSS", "desc": "CSS fundamentals, layouts, responsive design.", "parent": None, "order": 2},
            {"title": "JavaScript", "desc": "Core JavaScript language, ES6+, async patterns.", "parent": None, "order": 3},
            {"title": "Version Control", "desc": "Git, GitHub, branching strategies.", "parent": None, "order": 4},
            {"title": "Package Managers", "desc": "npm, yarn, pnpm.", "parent": None, "order": 5},
            {"title": "React", "desc": "React library for building user interfaces.", "parent": None, "order": 6},
            {"title": "TypeScript", "desc": "Typed JavaScript for large-scale applications.", "parent": None, "order": 7},
            {"title": "Testing", "desc": "Frontend testing strategies and tools.", "parent": None, "order": 8},
            {"title": "Performance", "desc": "Web performance optimization.", "parent": None, "order": 9},

            # HTML children (level 1)
            {"title": "Semantic Tags", "desc": "header, nav, main, article, section, footer elements.", "parent": "HTML", "order": 0},
            {"title": "Forms & Validation", "desc": "HTML5 form elements, input types, built-in validation.", "parent": "HTML", "order": 1},
            {"title": "Accessibility (a11y)", "desc": "ARIA roles, screen readers, keyboard navigation.", "parent": "HTML", "order": 2},

            # CSS children (level 1)
            {"title": "Flexbox", "desc": "One-dimensional layout with flex containers and items.", "parent": "CSS", "order": 0},
            {"title": "CSS Grid", "desc": "Two-dimensional grid layout system.", "parent": "CSS", "order": 1},
            {"title": "Responsive Design", "desc": "Media queries, mobile-first, fluid layouts.", "parent": "CSS", "order": 2},
            {"title": "CSS-in-JS & Modules", "desc": "Styled-components, CSS modules, Tailwind CSS.", "parent": "CSS", "order": 3},

            # JavaScript children (level 1)
            {"title": "DOM Manipulation", "desc": "querySelector, event listeners, DOM traversal.", "parent": "JavaScript", "order": 0},
            {"title": "ES6+ Features", "desc": "Arrow functions, destructuring, spread, modules, classes.", "parent": "JavaScript", "order": 1},
            {"title": "Async JavaScript", "desc": "Promises, async/await, fetch API, error handling.", "parent": "JavaScript", "order": 2},
            {"title": "Closures & Scope", "desc": "Execution context, lexical scope, closures, hoisting.", "parent": "JavaScript", "order": 3},

            # React children (level 1)
            {"title": "JSX & Components", "desc": "JSX syntax, functional components, props.", "parent": "React", "order": 0},
            {"title": "React Hooks", "desc": "useState, useEffect, useContext, custom hooks.", "parent": "React", "order": 1},
            {"title": "State Management", "desc": "Context API, Redux, Zustand, Jotai.", "parent": "React", "order": 2},
            {"title": "React Router", "desc": "Client-side routing, nested routes, dynamic params.", "parent": "React", "order": 3},

            # React Hooks children (level 2)
            {"title": "useState & useReducer", "desc": "Local component state management hooks.", "parent": "React Hooks", "order": 0},
            {"title": "useEffect", "desc": "Side effects, cleanup, dependency arrays.", "parent": "React Hooks", "order": 1},
            {"title": "useContext & Custom Hooks", "desc": "Sharing state across components, reusable hook patterns.", "parent": "React Hooks", "order": 2},
        ]

        title_to_id = {}
        for n in nodes_data:
            parent_id = title_to_id.get(n["parent"]) if n["parent"] else None
            node = RoadmapNode(
                roadmap_id=roadmap.id,
                title=n["title"],
                description=n["desc"],
                parent_id=parent_id,
                order_index=n["order"],
                resources={"links": [{"title": f"Learn {n['title']}", "url": f"https://developer.mozilla.org/en-US/search?q={n['title'].replace(' ', '+')}"}]},
            )
            db.add(node)
            await db.flush()
            await db.refresh(node)
            title_to_id[n["title"]] = node.id

        # -- Assign roadmap to learner --
        assignment = UserRoadmapAssignment(
            user_id=learner.id,
            roadmap_id=roadmap.id,
            assigned_by=admin.id,
        )
        db.add(assignment)
        
        # Unlock the first node in the roadmap
        first_node_res = await db.execute(
            select(RoadmapNode).where(RoadmapNode.roadmap_id == roadmap.id, RoadmapNode.parent_id == None).order_by(RoadmapNode.order_index)
        )
        first_node = first_node_res.scalars().first()
        if first_node:
            db.add(UserNodeProgress(
                user_id=learner.id,
                node_id=first_node.id,
                status=NodeStatus.in_progress
            ))
            
        await db.commit()

    print("✅ Seed complete!")
    print(f"   - 3 users (admin/learner/manager)")
    print(f"   - 1 roadmap: '{roadmap.title}' with {len(nodes_data)} nodes")
    print(f"   - Roadmap assigned to learner@skillnexus.com")
    print(f"\n   Login credentials:")
    print(f"   Admin:   admin@skillnexus.com / admin123")
    print(f"   Learner: learner@skillnexus.com / learner123")
    print(f"   Manager: manager@skillnexus.com / manager123")


if __name__ == "__main__":
    asyncio.run(seed())
