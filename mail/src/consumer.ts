import amqp from 'amqplib';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
dotenv.config();
// ye code rabbitmq se message receive karke user ko email send karega is code ko rabbitmq consumer kahte hai
export const startSendOtpConsumer = async () => {
    try {
        const connection = await amqp.connect({
            protocol: 'amqp',
            hostname: process.env.Rabbitmq_Host as string,
            port: 5672,
            username: process.env.Rabbitmq_Username as string,
            password: process.env.Rabbitmq_Password as string,
        });

        const channel = await connection.createChannel(); // rabbitmq se connection establish fir channel create karega 

    const queueName = "send-otp"

    await channel.assertQueue(queueName, { durable: true }); // check queuename exist hai ya nahi agar nahi to create karega 

    console.log("✅ Mail Service consumer started, listening for otp emails");
    channel.consume(queueName, async (msg) => {  // rabbitmq ki queue ko continuously listen karna or message receive karna
        if (msg){
            try {
                const {to, subject, body} = JSON.parse(msg.content.toString());

                const transporter = nodemailer.createTransport({
                    host:"smtp.gmail.com", // smtp server ka email 
                    port:465,
                    auth:{
                        user: process.env.USER, // nodemailer smtp server se connect karta ahi kisi email or uske google app password se fir 
                        pass: process.env.PASSWORD,  
                    }
                })
                await transporter.sendMail({  // is email mai message smtp server  gmail ka smtp server send karta ahi 
                    from: "Chat app",
                    to,
                    subject,
                    text: body,
                });
                
                console.log(`OTP mail send to ${to} successfully`);
                channel.ack(msg);

        } catch (error) {
            console.error("Failed to send OTP", error);
        }
     }} )
       
    } catch (error) {
        console.log("Failed to start rabbitmq consumer", error);
    }
};
