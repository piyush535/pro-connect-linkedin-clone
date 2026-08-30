import React, { useEffect } from "react";
import UserLayout from "@/layouts/UserLayout";
import DashboardLayout from "@/layouts/DashboardLayout";
import { useDispatch, useSelector } from "react-redux";
import {
  AcceptConnection,
  getAboutUser,
  getMyConnectionRequests,
} from "@/config/redux/action/authAction";
import { BASE_URL } from "@/config";
import Image from "next/image";
import styles from "./index.module.css";
import { useRouter } from "next/router";

export default function MyConnectionsPage() {
  const dispatch = useDispatch();
  const router = useRouter();

  const authState = useSelector((state) => state.auth);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      dispatch(getMyConnectionRequests({ token }));
      if (!authState.user) {
        dispatch(getAboutUser({ token }));
      }
    }
  }, [dispatch, authState.user]);

  const currentUserId = authState.user?.userId?._id || authState.user?._id;

  const rawRequests = authState?.connectionRequest;
  const requests = Array.isArray(rawRequests)
    ? rawRequests
    : (rawRequests?.connections && Array.isArray(rawRequests.connections) ? rawRequests.connections : []);

  // Received invitations awaiting current user's approval
  const pendingReceived = requests.filter((connection) => {
    if (connection.status_accepted !== null) return false;
    const receiverId = connection.connectionId?._id || connection.connectionId;
    return Boolean(currentUserId && String(receiverId) === String(currentUserId) && connection.userId);
  });

  // Sent invitations awaiting receiver's approval
  const pendingSent = requests.filter((connection) => {
    if (connection.status_accepted !== null) return false;
    const senderId = connection.userId?._id || connection.userId;
    return Boolean(currentUserId && String(senderId) === String(currentUserId) && connection.connectionId);
  });

  // Accepted connections
  const acceptedConnections = requests.filter((connection) => {
    return connection.status_accepted === true && connection.userId && connection.connectionId;
  });

  return (
    <UserLayout>
      <DashboardLayout>
        <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
          <div>
            <h3 style={{ marginBottom: "1rem" }}>
              Pending Invitations ({pendingReceived.length})
            </h3>
            {pendingReceived.length === 0 ? (
              <p style={{ color: "#777" }}>No pending invitations to connect</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                {pendingReceived.map((req, index) => {
                  const sender = req.userId;
                  return (
                    <div
                      onClick={() => {
                        if (sender?.username) {
                          router.push(`/view_profile/${sender.username}`);
                        }
                      }}
                      className={styles.userCard}
                      key={req._id || index}
                      style={{ cursor: "pointer" }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "1.2rem",
                          justifyContent: "space-between",
                          width: "100%",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                          <Image
                            src={
                              sender?.profilePicture
                                ? `${BASE_URL}/${sender.profilePicture}`
                                : `${BASE_URL}/default.jpg`
                            }
                            alt="Profile picture"
                            width={55}
                            height={55}
                            style={{ borderRadius: "50%", objectFit: "cover" }}
                          />
                          <div className={styles.userInfo}>
                            <h4 style={{ margin: 0 }}>{sender?.name || "User"}</h4>
                            <p style={{ margin: 0, color: "#666", fontSize: "0.9rem" }}>
                              @{sender?.username || "user"}
                            </p>
                          </div>
                        </div>

                        <div style={{ display: "flex", gap: "0.6rem" }}>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              dispatch(
                                AcceptConnection({
                                  connectionId: req._id,
                                  token: localStorage.getItem("token"),
                                  action: "reject",
                                })
                              );
                            }}
                            style={{
                              padding: "0.4rem 0.9rem",
                              borderRadius: "8px",
                              border: "1px solid #ccc",
                              background: "#fff",
                              color: "#666",
                              cursor: "pointer",
                            }}
                          >
                            Decline
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              dispatch(
                                AcceptConnection({
                                  connectionId: req._id,
                                  token: localStorage.getItem("token"),
                                  action: "accept",
                                })
                              );
                            }}
                            className={styles.connectedButton}
                            style={{
                              background: "#0077b5",
                              color: "#fff",
                              border: "none",
                              padding: "0.4rem 1rem",
                              borderRadius: "8px",
                              cursor: "pointer",
                              fontWeight: 600,
                            }}
                          >
                            Accept
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {pendingSent.length > 0 && (
            <div>
              <h3 style={{ marginBottom: "1rem" }}>
                Sent Requests ({pendingSent.length})
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                {pendingSent.map((req, index) => {
                  const recipient = req.connectionId;
                  return (
                    <div
                      onClick={() => {
                        if (recipient?.username) {
                          router.push(`/view_profile/${recipient.username}`);
                        }
                      }}
                      className={styles.userCard}
                      key={req._id || index}
                      style={{ cursor: "pointer" }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "1.2rem",
                          justifyContent: "space-between",
                          width: "100%",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                          <Image
                            src={
                              recipient?.profilePicture
                                ? `${BASE_URL}/${recipient.profilePicture}`
                                : `${BASE_URL}/default.jpg`
                            }
                            alt="Profile picture"
                            width={55}
                            height={55}
                            style={{ borderRadius: "50%", objectFit: "cover" }}
                          />
                          <div className={styles.userInfo}>
                            <h4 style={{ margin: 0 }}>{recipient?.name || "User"}</h4>
                            <p style={{ margin: 0, color: "#666", fontSize: "0.9rem" }}>
                              @{recipient?.username || "user"}
                            </p>
                          </div>
                        </div>
                        <span
                          style={{
                            fontSize: "0.85rem",
                            color: "#888",
                            padding: "0.3rem 0.8rem",
                            background: "#f0f0f0",
                            borderRadius: "6px",
                          }}
                        >
                          Pending Response
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <h3 style={{ marginBottom: "1rem" }}>
              My Network ({acceptedConnections.length})
            </h3>
            {acceptedConnections.length === 0 ? (
              <p style={{ color: "#777" }}>No connections yet. Start connecting with professionals!</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                {acceptedConnections.map((conn, index) => {
                  const partner =
                    currentUserId &&
                    (String(conn.userId?._id) === String(currentUserId) || String(conn.userId) === String(currentUserId))
                      ? conn.connectionId
                      : conn.userId;

                  return (
                    <div
                      onClick={() => {
                        if (partner?.username) {
                          router.push(`/view_profile/${partner.username}`);
                        }
                      }}
                      className={styles.userCard}
                      key={conn._id || index}
                      style={{ cursor: "pointer" }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "1.2rem",
                          justifyContent: "space-between",
                          width: "100%",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                          <Image
                            src={
                              partner?.profilePicture
                                ? `${BASE_URL}/${partner.profilePicture}`
                                : `${BASE_URL}/default.jpg`
                            }
                            alt="Profile picture"
                            width={55}
                            height={55}
                            style={{ borderRadius: "50%", objectFit: "cover" }}
                          />
                          <div className={styles.userInfo}>
                            <h4 style={{ margin: 0 }}>{partner?.name || "User"}</h4>
                            <p style={{ margin: 0, color: "#666", fontSize: "0.9rem" }}>
                              @{partner?.username || "user"}
                            </p>
                          </div>
                        </div>

                        <span
                          style={{
                            fontSize: "0.85rem",
                            color: "#0077b5",
                            fontWeight: 600,
                            padding: "0.3rem 0.8rem",
                            border: "1px solid #0077b5",
                            borderRadius: "6px",
                          }}
                        >
                          Connected
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </DashboardLayout>
    </UserLayout>
  );
}
