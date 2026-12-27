"use client";

import { useEffect, useState, useCallback, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import NotificationBell from "@/components/NotificationBell";
import { supabase } from "@/lib/supabase";
import { api } from "@/lib/api";

import type {
    User,
    Task,
    Employee,
    TaskStatus,
    DashboardStats
} from "@/types";


async function loadDashboard() {
    const user = await api<User>("/me");

    const [tasks, stats, employees] = await Promise.all([
        api<Task[]>("/tasks"),
        api<DashboardStats>("/dashboard"),
        user.role === "manager"
            ? api<Employee[]>("/employees")
            : Promise.resolve<Employee[]>([])
    ]);

    

    return { user, tasks, stats, employees };
}

type DashboardData = Awaited<ReturnType<typeof loadDashboard>>;


export default function Dashboard() {
    const router = useRouter();

    const [data, setData] = useState<DashboardData | null>(null);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const refreshDashboard = useCallback(async () => {
        const updatedData = await loadDashboard();
        setData(updatedData);
    }, []);

    useEffect(() => {
        async function initialize() {
            try {
                const { data: sessionData } =
                    await supabase.auth.getSession();

                if (!sessionData.session) {
                    router.replace("/login");
                    return;
                }

                setData(await loadDashboard());
            } catch (err) {
                setError(
                    err instanceof Error ? err.message : "Unable to load dashboard"
                );
            } finally {
                setLoading(false);
            }
        }

        void initialize();
    }, [router]);


    async function mutate(action: () => Promise<unknown>) {
        setBusy(true);
        setError("");

        try {
            await action();
            setData(await loadDashboard());
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Operation failed"
            );
        } finally {
            setBusy(false);
        }
    }


    async function createTask(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();

        const formElement = e.currentTarget;
        const form = new FormData(formElement);

        await mutate(async () => {
            await api<Task>("/tasks", {
                method: "POST",
                body: JSON.stringify({
                    title: form.get("title"),
                    description: form.get("description"),
                    assigned_to: form.get("assigned_to")
                })
            });

            formElement.reset();
        });
    }


    async function updateStatus(
        taskId: string,
        status: TaskStatus
    ) {
        await mutate(() =>
            api<Task>(`/tasks/${taskId}/status`, {
                method: "PATCH",
                body: JSON.stringify({ status })
            })
        );
    }


    async function logout() {
        const { error } = await supabase.auth.signOut();

        if (error) {
            setError(error.message);
            return;
        }

        router.replace("/login");
        router.refresh();


    }


    if (loading) {
        return <p className="p-8">Loading dashboard...</p>;
    }

    if (!data) {
        return (
            <main className="space-y-4 p-8">
                <p>{error || "Authentication required"}</p>

                <button onClick={() => router.replace("/login")}>
                    Return to login
                </button>
            </main>
        );
    }

    const { user, tasks, stats, employees } = data;

    const inputClass =
        "w-full rounded-lg border border-slate-300 p-3";

    return (
        <main className="min-h-screen bg-slate-100 p-6 text-slate-900">
            <div className="mx-auto max-w-6xl space-y-6">

                <header className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold">
                            Welcome, {user.name}
                        </h1>

                        <p className="capitalize text-slate-500">
                            {user.role}
                        </p>
                    </div>

                    <div className="flex items-center gap-5">
                        <NotificationBell onUpdate={refreshDashboard} />

                        <button
                            onClick={logout}
                            className="rounded-lg border px-4 py-2"
                        >
                            Logout
                        </button>
                    </div>
                </header>

                {error && (
                    <p className="rounded-lg bg-red-100 p-3 text-red-700">
                        {error}
                    </p>
                )}

                <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
                    {Object.entries(stats).map(([key, value]) => (
                        <div
                            key={key}
                            className="rounded-xl bg-white p-5 shadow-sm"
                        >
                            <p className="capitalize text-slate-500">
                                {key.replaceAll("_", " ")}
                            </p>

                            <h2 className="text-3xl font-bold">{value}</h2>
                        </div>
                    ))}
                </section>

                {user.role === "manager" && (
                    <form
                        onSubmit={createTask}
                        className="space-y-4 rounded-xl bg-white p-6"
                    >
                        <h2 className="text-lg font-semibold">
                            Assign a task
                        </h2>

                        <input
                            name="title"
                            placeholder="Task title"
                            maxLength={120}
                            className={inputClass}
                            required
                        />

                        <textarea
                            name="description"
                            placeholder="Task description"
                            maxLength={2000}
                            className={inputClass}
                        />

                        <select
                            name="assigned_to"
                            className={inputClass}
                            defaultValue=""
                            required
                        >
                            <option value="" disabled>
                                Select employee
                            </option>

                            {employees.map(employee => (
                                <option key={employee.id} value={employee.id}>
                                    {employee.name}
                                </option>
                            ))}
                        </select>

                        <button
                            disabled={busy || employees.length === 0}
                            className="rounded-lg bg-blue-600 px-5 py-3 text-white disabled:opacity-50"
                        >
                            Create task
                        </button>
                    </form>
                )}

                <section className="space-y-4">
                    <h2 className="text-xl font-semibold">Tasks</h2>

                    <div className="overflow-x-auto rounded-xl bg-white">
                        <table className="w-full min-w-[800px] text-left text-sm">
                            <thead className="bg-slate-200">
                                <tr>
                                    <th className="p-4">Title</th>
                                    <th className="p-4">Description</th>
                                    <th className="p-4">Assigned To</th>
                                    <th className="p-4">Assigned By</th>
                                    <th className="p-4">Date</th>
                                    <th className="p-4">Status</th>
                                </tr>
                            </thead>

                            <tbody>
                                {tasks.map(task => (
                                    <tr key={task.id} className="border-b hover:bg-slate-50">
                                        <td className="p-4 font-medium">{task.title}</td>

                                        <td className="p-4">{task.description}</td>

                                        <td className="p-4">
                                            {task.assignee?.name || "Unknown"}
                                        </td>

                                        <td className="p-4">
                                            {task.assigned_by?.name || "Unknown"}
                                        </td>

                                        <td className="p-4 whitespace-nowrap">
                                            {new Date(task.created_at).toLocaleDateString("en-IN", {
                                                day: "2-digit",
                                                month: "short",
                                                year: "numeric"
                                            })}
                                        </td>

                                        <td className="p-4">
                                            <select
                                                value={task.status}
                                                disabled={busy}
                                                aria-label={`Status of ${task.title}`}
                                                onChange={e =>
                                                    updateStatus(task.id, e.target.value as TaskStatus)
                                                }
                                                className={`rounded-lg border p-2 ${task.status === "completed"
                                                    ? "bg-green-100 text-green-700"
                                                    : task.status === "in_progress"
                                                        ? "bg-blue-100 text-blue-700"
                                                        : "bg-yellow-100 text-yellow-700"
                                                    }`}
                                            >
                                                <option value="pending">Pending</option>
                                                <option value="in_progress">In progress</option>
                                                <option value="completed">Completed</option>
                                            </select>
                                        </td>
                                    </tr>
                                ))}

                                {tasks.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="p-8 text-center text-slate-500">
                                            No tasks available.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        </main>
    );
}