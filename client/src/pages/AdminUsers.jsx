import { useEffect, useState } from "react";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useApi } from "@/lib/api";

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" })
    : "Never";

const AdminUsers = () => {
  const api = useApi();
  const [users, setUsers] = useState();
  const [error, setError] = useState("");

  useEffect(() => {
    if (!api.isLoaded) return;
    const load = () =>
      api.get("/admin/users").then(
        (data) => { setUsers(data); setError(""); },
        (e) => setError(e.message)
      );
    load();
    const interval = setInterval(load, 30000);
    return () => clearInterval(interval);
  }, [api]);

  if (error) return <p className="text-destructive">{error}</p>;
  if (!users) return <div className="h-64 animate-pulse rounded-2xl bg-muted" />;

  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight">Users</h1>
      <p className="mt-1 text-muted-foreground">{users.length} registered · refreshes every 30 seconds</p>
      <div className="mt-6 overflow-auto rounded-2xl border bg-card">
        <Table>
          <TableCaption>Total User: {users.length}</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[60px]"><span className="sr-only">Photo</span></TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Created At</TableHead>
              <TableHead>Last SignIn</TableHead>
              <TableHead className="text-right">Role</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => (
              <TableRow key={user.id}>
                <TableCell>
                  <img className="size-9 rounded-full" src={user.imageUrl} width={36} height={36} alt="" />
                </TableCell>
                <TableCell>{user.name}</TableCell>
                <TableCell><a href={`mailto:${user.email}`}>{user.email}</a></TableCell>
                <TableCell>{formatDate(user.createdAt)}</TableCell>
                <TableCell>{formatDate(user.lastSignInAt)}</TableCell>
                <TableCell className="text-right">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${user.isAdmin ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>{user.isAdmin ? "Admin" : "User"}</span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default AdminUsers;
