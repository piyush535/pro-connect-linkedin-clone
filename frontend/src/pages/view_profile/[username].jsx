import DashboardLayout from "@/layouts/DashboardLayout";
import UserLayout from "@/layouts/UserLayout";
import React, { useEffect, useMemo, useState } from "react";
import styles from "./index.module.css";
import { BASE_URL, clientServer } from "@/config";
import Image from "next/image";
import { useRouter } from "next/router";
import { useDispatch, useSelector } from "react-redux";
import { getAllPosts } from "@/config/redux/action/postAction";
import {
  getMyConnectionRequests,
  getConnectionsRequest,
  sendConnectionRequest,
  getAboutUser,
} from "@/config/redux/action/authAction";

export default function ViewProfilePage({ userProfile }) {
  const router = useRouter();
  const dispatch = useDispatch();

  const postState = useSelector((state) => state.post);
  const authState = useSelector((state) => state.auth);

  const [isConnecting, setIsConnecting] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadMessage, setDownloadMessage] = useState("");

  const userPosts = useMemo(() => {
    if (!postState?.posts || !router.query.username) return [];
    return postState.posts.filter((post) => {
      return post.userId?.username === router.query.username;
    });
  }, [postState.posts, router.query.username]);

  const targetUserId = userProfile?.userId?._id;
  const currentUserId = authState.user?.userId?._id || authState.user?._id;
  const isOwnProfile = Boolean(
    targetUserId && currentUserId && String(targetUserId) === String(currentUserId)
  );

  const connection = useMemo(() => {
    if (!targetUserId || !Array.isArray(authState?.connections)) return null;
    return authState.connections.find((user) => {
      const uId = user.userId?._id || user.userId;
      const cId = user.connectionId?._id || user.connectionId;
      return (
        (String(uId) === String(targetUserId) || String(cId) === String(targetUserId)) &&
        (String(uId) === String(currentUserId) || String(cId) === String(currentUserId))
      );
    });
  }, [authState.connections, targetUserId, currentUserId]);

  const isCurrentUserInConnection = Boolean(connection);
  const isConnectionPending = connection?.status_accepted === null;
  const isConnected = connection?.status_accepted === true;

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      dispatch(getAllPosts());
      dispatch(getConnectionsRequest({ token }));
      dispatch(getMyConnectionRequests({ token }));
      if (!authState.user) {
        dispatch(getAboutUser({ token }));
      }
    }
  }, [dispatch, authState.user]);

  const handleDownloadResume = async () => {
    if (isDownloading || !targetUserId) return;
    setIsDownloading(true);
    setDownloadMessage("Generating resume PDF...");

    try {
      const response = await clientServer.get(
        `/user/download_resume?id=${targetUserId}`
      );
      if (response.data?.data) {
        const fileUrl = `${BASE_URL}/${response.data.data}`;
        const link = document.createElement("a");
        link.href = fileUrl;
        link.target = "_blank";
        link.download = `${userProfile.userId.username || "profile"}-resume.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setDownloadMessage("Downloaded successfully!");
        setTimeout(() => setDownloadMessage(""), 3000);
      }
    } catch (err) {
      console.error("Failed to download resume:", err);
      setDownloadMessage(err.response?.data?.message || "Failed to download resume");
      setTimeout(() => setDownloadMessage(""), 4000);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleConnect = async () => {
    const token = localStorage.getItem("token");
    if (token && targetUserId) {
      setIsConnecting(true);
      await dispatch(
        sendConnectionRequest({
          token,
          user_id: targetUserId,
        })
      );
      await dispatch(getConnectionsRequest({ token }));
      await dispatch(getMyConnectionRequests({ token }));
      setIsConnecting(false);
    }
  };

  if (!userProfile || !userProfile.userId) {
    return (
      <UserLayout>
        <DashboardLayout>
          <div style={{ padding: "2rem", textAlign: "center" }}>
            <h2>User Profile Not Found</h2>
          </div>
        </DashboardLayout>
      </UserLayout>
    );
  }

  return (
    <UserLayout>
      <DashboardLayout>
        <div className={styles.container}>
          <div className={styles.backDropContainer}>
            <Image
              className={styles.backDrop}
              src={
                userProfile.userId?.profilePicture
                  ? `${BASE_URL}/${userProfile.userId.profilePicture}`
                  : `${BASE_URL}/default.jpg`
              }
              alt="Profile picture"
              width={150}
              height={150}
              style={{ objectFit: "cover", borderRadius: "50%" }}
            />
          </div>

          <div className={styles.profileContainer__details}>
            <div className={styles.profileContainer__flex}>
              <div style={{ flex: "0.8" }}>
                <div
                  style={{
                    display: "flex",
                    width: "fit-content",
                    alignItems: "center",
                    gap: "1.2rem",
                  }}
                >
                  <h2>{userProfile.userId.name}</h2>
                  <p style={{ color: "grey" }}>
                    @{userProfile.userId.username}
                  </p>
                </div>

                {userProfile.currentPost && (
                  <p style={{ color: "#555", marginTop: "4px", fontWeight: "500" }}>
                    {userProfile.currentPost}
                  </p>
                )}

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "1.2rem",
                    marginTop: "0.8rem",
                  }}
                >
                  {isOwnProfile ? (
                    <button
                      onClick={() => router.push("/profile")}
                      className={styles.connectedButton}
                    >
                      Edit Profile
                    </button>
                  ) : isCurrentUserInConnection && (isConnected || isConnectionPending) ? (
                    <button
                      className={styles.connectedButton}
                      disabled
                      style={{ cursor: "default" }}
                    >
                      {isConnected ? "✓ Connected" : "⏳ Pending"}
                    </button>
                  ) : (
                    <button
                      onClick={handleConnect}
                      disabled={isConnecting}
                      className={styles.connectBtn}
                    >
                      {isConnecting ? "Sending..." : "Connect"}
                    </button>
                  )}

                  <div
                    onClick={handleDownloadResume}
                    style={{
                      cursor: isDownloading ? "not-allowed" : "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.4rem",
                    }}
                    title="Download Profile Resume (PDF)"
                  >
                    <svg
                      style={{
                        width: "1.5em",
                        height: "1.5em",
                        color: "#0077b5",
                        opacity: isDownloading ? 0.6 : 1,
                      }}
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={1.5}
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3"
                      />
                    </svg>
                    <span style={{ fontSize: "0.85rem", color: "#0077b5", fontWeight: 600 }}>
                      {isDownloading ? "Downloading..." : "Resume"}
                    </span>
                  </div>
                </div>

                {downloadMessage && (
                  <p
                    style={{
                      fontSize: "0.85rem",
                      color: downloadMessage.includes("Fail") ? "red" : "#0077b5",
                      marginTop: "0.4rem",
                    }}
                  >
                    {downloadMessage}
                  </p>
                )}

                <div style={{ marginTop: "1rem" }}>
                  <p>{userProfile.bio}</p>
                </div>
              </div>
              <div style={{ flex: "0.2" }}>
                <h3>Recent Activity</h3>
                {userPosts.length === 0 ? (
                  <p style={{ color: "#888", fontSize: "0.85rem", marginTop: "0.5rem" }}>
                    No posts shared yet
                  </p>
                ) : (
                  userPosts.map((post) => {
                    return (
                      <div key={post._id} className={styles.postCard}>
                        <div className={styles.card}>
                          {post.media ? (
                            <div className={styles.card__profileContainer}>
                              <Image
                                src={`${BASE_URL}/${post.media}`}
                                alt="Activity"
                                width={50}
                                height={50}
                                style={{ borderRadius: "6px", objectFit: "cover" }}
                              />
                            </div>
                          ) : null}
                          <p>{post.body}</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          <div className="workHistory" style={{ marginTop: "1.5rem" }}>
            <h4>Work History</h4>
            <div className={styles.workHistoryContainer}>
              {(userProfile.pastWork || []).length === 0 ? (
                <p style={{ color: "#888" }}>No work history added</p>
              ) : (
                userProfile.pastWork.map((work, index) => {
                  return (
                    <div key={index} className={styles.workHistoryCard}>
                      <p
                        style={{
                          fontWeight: "bold",
                          display: "flex",
                          alignItems: "center",
                          gap: "0.8rem",
                        }}
                      >
                        {work.company} - {work.position}
                      </p>
                      <p style={{ color: "#666", fontSize: "0.9rem" }}>{work.years}</p>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </DashboardLayout>
    </UserLayout>
  );
}

export async function getServerSideProps(context) {
  try {
    const request = await clientServer.get(
      "/user/get_profile_based_on_username",
      {
        params: {
          username: context.query.username,
        },
      }
    );
    return { props: { userProfile: request.data.profile || null } };
  } catch (err) {
    return { props: { userProfile: null } };
  }
}
