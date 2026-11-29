import amqp from 'amqplib';
// amqplib use rabbitmq server ke sath communicate karne ke liye
let channel: amqp.Channel;

export const connectRabbitMQ = async () => {
    try {
      const connection = await amqp.connect({
  protocol: 'amqp',
  hostname: process.env.Rabbitmq_Host as string,
  port: 5672,
  username: process.env.Rabbitmq_Username as string,
  password: process.env.Rabbitmq_Password as string,
});
        channel = await connection.createChannel();  // communication channel create
        console.log('RabbitMQ connected successfully');
    } catch (error) {
        console.error('Error connecting to RabbitMQ:', error);
    }
};
// ye code rabbitmq server se connect karta hai fir connection ke through ak channel create karta hai is channel se rabbitmq ke saath backend node.js communication karta hai 
export const publishToQueue = async (queueName: string, message: any) => {
    if (!channel) {
        console.error('RabbitMQ channel is not initialized');
        return;
    }
    await channel.assertQueue(queueName, { durable: true });// emailqueue exist karti hai to use karga nahi to create karega
    channel.sendToQueue(queueName, Buffer.from(JSON.stringify(message)), { persistent: true }); // message ko rabbitmq ki specified queue mein send karta hai
}
// node.js backend se rabbitmq ki queue main message send kar sake