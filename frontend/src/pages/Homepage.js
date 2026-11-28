import React from 'react';
import { Link } from 'react-router-dom';
import { Box, Button, Container, Grid, Typography } from '@mui/material';
import styled from 'styled-components';
import Students from "../assets/students.svg";
import { LightPurpleButton } from '../components/buttonStyles';
import AnimatedSchoolScene from '../components/AnimatedSchoolScene';

const Homepage = () => (
    <StyledPage>
        <AnimatedSchoolScene />
        <Container maxWidth="lg">
            <Grid container spacing={{ xs: 5, md: 8 }} alignItems="center">
                <Grid item xs={12} md={6}>
                    <HeroCopy>
                        <Eyebrow>School management, made simple</Eyebrow>
                        <StyledTitle>
                            Welcome to
                            <br />
                            School Management
                            <br />
                            System
                        </StyledTitle>
                        <StyledText>
                            Streamline school management, class organization, and add students and faculty.
                            Seamlessly track attendance, assess performance, and provide feedback.
                            Access records, view marks, and communicate effortlessly.
                        </StyledText>
                        <ActionGroup>
                            <StyledLink to="/choose">
                                <LightPurpleButton variant="contained" fullWidth>
                                    Login
                                </LightPurpleButton>
                            </StyledLink>
                            <StyledLink to="/chooseasguest">
                                <GuestButton variant="outlined" fullWidth>
                                    Login as Guest
                                </GuestButton>
                            </StyledLink>
                        </ActionGroup>
                        <SignupText>
                            Don't have an account?{' '}
                            <SignupLink to="/register">Sign up</SignupLink>
                        </SignupText>
                    </HeroCopy>
                </Grid>
                <Grid item xs={12} md={6}>
                    <IllustrationFrame>
                        <Illustration src={Students} alt="Students learning together" />
                        <IllustrationCaption>
                            <Typography variant="subtitle1" fontWeight={700}>
                                One school. One connected community.
                            </Typography>
                            <Typography variant="body2">
                                A simpler way for students, teachers, and administrators to stay in sync.
                            </Typography>
                        </IllustrationCaption>
                    </IllustrationFrame>
                </Grid>
            </Grid>
        </Container>
        <DecorativeGlow aria-hidden="true" />
    </StyledPage>
);

export default Homepage;

const StyledPage = styled.main`
    position: relative;
    isolation: isolate;
    display: flex;
    min-height: 100vh;
    min-height: 100dvh;
    align-items: center;
    overflow: hidden;
    padding: clamp(2rem, 7vw, 6rem) 0;
    background:
        radial-gradient(circle at 82% 18%, rgba(196, 181, 253, 0.32), transparent 28rem),
        linear-gradient(135deg, #f8f7ff 0%, #f5f3fc 52%, #eef2ff 100%);

    & > .MuiContainer-root {
        position: relative;
        z-index: 1;
    }
`;

const HeroCopy = styled(Box)`
    position: relative;
    z-index: 1;
    max-width: 620px;
`;

const Eyebrow = styled.span`
    display: inline-flex;
    align-items: center;
    margin-bottom: 1.25rem;
    padding: 0.5rem 0.85rem;
    border: 1px solid rgba(127, 86, 218, 0.18);
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.72);
    color: #6941c6;
    font-size: 0.76rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
`;

const StyledTitle = styled.h1`
    color: #211b36;
    font-size: clamp(2.4rem, 5vw, 4.25rem);
    font-weight: 750;
    letter-spacing: -0.055em;
    line-height: 1.08;
    transform-origin: left center;
    transition: color 180ms ease, transform 180ms ease, text-shadow 180ms ease;

    &:hover {
        transform: perspective(900px) rotateY(-2deg) translateZ(5px);
        color: #332250;
        text-shadow: 0 10px 24px rgba(67, 45, 114, 0.12);
    }

    @media (max-width: 600px) {
        font-size: clamp(2.3rem, 11vw, 3.4rem);
    }

    @media (prefers-reduced-motion: reduce) {
        transition: none;

        &:hover {
            transform: none;
        }
    }
`;

const StyledText = styled.p`
    max-width: 560px;
    margin-top: 1.5rem;
    color: #66637a;
    font-size: clamp(1rem, 1.35vw, 1.12rem);
    line-height: 1.8;
`;

const ActionGroup = styled.div`
    display: flex;
    gap: 0.85rem;
    width: min(100%, 430px);
    margin-top: 2rem;

    @media (max-width: 420px) {
        flex-direction: column;
    }
`;

const StyledLink = styled(Link)`
    flex: 1;
    text-decoration: none;
`;

const GuestButton = styled(Button)`
    && {
        min-height: 48px;
        border: 1px solid rgba(105, 65, 198, 0.32);
        border-radius: 12px;
        color: #6941c6;
        font-weight: 650;
        transition: background-color 160ms ease, transform 160ms ease, box-shadow 160ms ease;

        &:hover {
            transform: translateY(-2px);
            border-color: #6941c6;
            background: rgba(127, 86, 218, 0.08);
            box-shadow: 0 8px 18px rgba(48, 34, 89, 0.08);
        }
    }
`;

const SignupText = styled.p`
    margin-top: 1.35rem;
    color: #777487;
    font-size: 0.95rem;
`;

const SignupLink = styled(Link)`
    color: #6941c6;
    font-weight: 700;
    text-decoration: none;

    &:hover {
        text-decoration: underline;
        text-underline-offset: 3px;
    }
`;

const IllustrationFrame = styled.div`
    position: relative;
    z-index: 1;
    overflow: hidden;
    padding: clamp(1rem, 3vw, 2rem);
    border: 1px solid rgba(255, 255, 255, 0.85);
    border-radius: 2rem;
    background: linear-gradient(145deg, rgba(255, 255, 255, 0.92), rgba(239, 234, 255, 0.86));
    box-shadow: 0 28px 80px rgba(58, 39, 110, 0.14);
    transition: transform 220ms ease, box-shadow 220ms ease;
    transform-style: preserve-3d;

    &:hover {
        transform: perspective(1100px) rotateX(1.5deg) rotateY(-2deg) translateY(-5px) scale(1.01);
        box-shadow: 0 34px 90px rgba(58, 39, 110, 0.2);
    }

    @media (max-width: 899px) {
        max-width: 600px;
        margin: 0 auto;
    }

    @media (prefers-reduced-motion: reduce) {
        transition: none;

        &:hover {
            transform: none;
        }
    }
`;

const Illustration = styled.img`
    display: block;
    width: 100%;
    max-height: 430px;
    object-fit: contain;
`;

const IllustrationCaption = styled.div`
    display: grid;
    gap: 0.35rem;
    margin: 0.5rem 0.25rem 0;
    padding: 1rem 1.2rem;
    border: 1px solid rgba(127, 86, 218, 0.1);
    border-radius: 1rem;
    background: rgba(255, 255, 255, 0.76);
    color: #29233d;

    p {
        color: #777487;
        line-height: 1.55;
    }
`;

const DecorativeGlow = styled.div`
    position: absolute;
    right: -9rem;
    bottom: -12rem;
    width: 26rem;
    height: 26rem;
    border-radius: 50%;
    background: rgba(181, 159, 241, 0.2);
    filter: blur(2px);
    pointer-events: none;
`;
