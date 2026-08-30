import UserLayout from '@/layouts/UserLayout';
import { useRouter } from 'next/router';
import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import styles from './style.module.css';
import { reset, emptyMessage } from '@/config/redux/reducer/authReducer/index';
import { loginUser, registerUser } from '@/config/redux/action/authAction';

function LoginComponent() {
    const authState = useSelector((state) => state.auth);
    const router = useRouter();
    const dispatch = useDispatch();
    const [userLoginMethod, setUserLoginMethod] = useState(false);
    const [email, setEmailAddress] = useState("");
    const [password, setPassword] = useState("");
    const [username, setUsername] = useState("");
    const [name, setName] = useState("");

    useEffect(() => {
        if(authState.loggedIn) {
            router.push("/dashboard");
        }
    }, [authState.loggedIn, router])

    useEffect(() => {
        if(localStorage.getItem("token")) {
            router.push("/dashboard");
        }
    }, [router])

    useEffect(() => {
        dispatch(emptyMessage());
    }, [userLoginMethod, dispatch])

    const handleRegister = () => {
        console.log("registering..")
        dispatch(registerUser({username, password, email, name}))
    }

    const handleLogin = () => {
        console.log("login...");
        dispatch(loginUser({email, password}))
    }

    return (
        <UserLayout>
            <div className={styles.container}>
                <div className={styles.cardContainer}>
                    <div className={styles.cardContainer__left}>
                        <p className={styles.cardleft__heading}>{userLoginMethod ? "Sign In" : "Sign Up"}</p>
                        <p style={{color: authState.isError ? "red" : "green", minHeight: "1.2rem", margin: "0.4rem 0"}}> {authState.message} </p>
                        <div className={styles.inputContainers}>
                            {!userLoginMethod && <div className={styles.inputRow}>
                                <input onChange={(e) => setUsername(e.target.value)} className={styles.inputField} type='text' placeholder='Username'/>
                                <input onChange={(e) => setName(e.target.value)} className={styles.inputField} type='text' placeholder='Name'/>
                            </div>}
                            <input onChange={(e) => setEmailAddress(e.target.value)} className={styles.inputField} type='email' placeholder='Email'/>
                            <input onChange={(e) => setPassword(e.target.value)} className={styles.inputField} type='password' placeholder='Password'/>
                            <div onClick={() => {
                                if(userLoginMethod) {
                                    handleLogin();
                                } else {
                                    handleRegister();
                                }
                                }} className={styles.buttonWithOutline}>
                                    <p> { userLoginMethod ? "Sign In" : "Sign Up" }</p>
                            </div>
                        </div>
                    </div>
                    <div className={styles.cardContainer__right}>
                        {userLoginMethod ? <p>Don&apos;t have an Account?</p> : <p>Already have an Account?</p>}
                        <div onClick={() => {
                            setUserLoginMethod(!userLoginMethod)
                        }} style={{ color: "black", textAlign: "center"}} className={styles.buttonWithOutline}>
                            <p> {userLoginMethod ? "Sign Up" : "Sign In"} </p>
                        </div>
                    </div>
                </div>
            </div>
        </UserLayout>
    )
}

export default LoginComponent;